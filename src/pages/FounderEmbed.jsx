import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import FounderInterview from '../components/founder/FounderInterview';
import CompanyStage from '../components/founder/CompanyStage';
import ValuationAnalysis from '../components/founder/ValuationAnalysis';
import QSBSChecker from '../components/founder/QSBSChecker';
import TrustStrategy from '../components/founder/TrustStrategy';
import TimingWindows from '../components/founder/TimingWindows';
import Implementation from '../components/founder/Implementation';
import { API } from '../config';
import { 
  ChevronLeft, ChevronRight, AlertCircle, CheckCircle, 
  Shield, Brain, Loader, Lock
} from 'lucide-react';

// Embedded version of FounderBuilder for iframe usage
function FounderEmbed() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  
  const [isValidating, setIsValidating] = useState(true);
  const [isValid, setIsValid] = useState(false);
  const [userId, setUserId] = useState(null);
  const [customization, setCustomization] = useState({});
  const [sessionId, setSessionId] = useState(null);
  
  const [currentStep, setCurrentStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    companyName: '',
    companyStage: '',
    founderName: '',
    founderEmail: '',
    equityPercentage: '',
    currentValuation: '',
    projectedExitValuation: '',
    hasRaisedFunding: false,
    qsbsEligible: null,
    maritalStatus: '',
    hasChildren: false,
    numberOfChildren: 0,
    taxOptimizationPriority: 'high',
    controlRetentionPriority: 'high',
    assetProtectionPriority: 'medium',
    hasExistingTrusts: false,
    recommendedTrusts: [],
    estimatedTaxSavings: 0,
    urgentActions: [],
    timingWindows: []
  });

  // Validate iframe token on mount
  useEffect(() => {
    validateToken();
  }, [token]);

  // Send height updates to parent window
  useEffect(() => {
    const sendHeightUpdate = () => {
      if (window.parent !== window) {
        const height = document.body.scrollHeight;
        window.parent.postMessage({ 
          type: 'heir-resize', 
          height: height 
        }, '*');
      }
    };

    // Initial height
    sendHeightUpdate();
    
    // Update on resize
    const resizeObserver = new ResizeObserver(sendHeightUpdate);
    resizeObserver.observe(document.body);
    
    return () => resizeObserver.disconnect();
  }, [currentStep]);

  // Create or load session
  useEffect(() => {
    if (isValid && userId) {
      createOrLoadSession();
    }
  }, [isValid, userId]);

  const validateToken = async () => {
    if (!token) {
      setError('No access token provided');
      setIsValidating(false);
      return;
    }

    try {
      const response = await fetch(`${API.URL}/api/founder/validate-iframe/${token}`);
      const data = await response.json();
      
      if (data.valid) {
        setIsValid(true);
        setUserId(data.userId);
        setCustomization(data.customization || {});
      } else {
        setError(data.error || 'Invalid token');
      }
    } catch (err) {
      console.error('Token validation error:', err);
      setError('Failed to validate access');
    } finally {
      setIsValidating(false);
    }
  };

  const createOrLoadSession = async () => {
    try {
      // Check for existing session in localStorage
      const savedSessionId = localStorage.getItem(`heir_founder_session_${userId}`);
      
      if (savedSessionId) {
        // Load existing session
        const response = await fetch(`${API.URL}/api/founder/session/${savedSessionId}`);
        if (response.ok) {
          const data = await response.json();
          setSessionId(savedSessionId);
          setFormData(data.session.formData || formData);
          return;
        }
      }

      // Create new session
      const response = await fetch(`${API.URL}/api/founder/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          formData, 
          userId 
        })
      });

      if (response.ok) {
        const data = await response.json();
        setSessionId(data.sessionId);
        localStorage.setItem(`heir_founder_session_${userId}`, data.sessionId);
      }
    } catch (err) {
      console.error('Session error:', err);
    }
  };

  const saveProgress = async (data, completedStep = null) => {
    if (!sessionId) return;

    try {
      await fetch(`${API.URL}/api/founder/session/${sessionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formData: data,
          completedStep
        })
      });
    } catch (err) {
      console.error('Save progress error:', err);
    }
  };

  const steps = [
    {
      title: "Interview",
      component: FounderInterview,
      description: "Tell me about your company and goals"
    },
    {
      title: "Stage",
      component: CompanyStage,
      description: "Assess your company stage"
    },
    {
      title: "Valuation",
      component: ValuationAnalysis,
      description: "Analyze valuations"
    },
    {
      title: "QSBS",
      component: QSBSChecker,
      description: "Check QSBS eligibility"
    },
    {
      title: "Strategy",
      component: TrustStrategy,
      description: "Trust recommendations"
    },
    {
      title: "Timing",
      component: TimingWindows,
      description: "Critical deadlines"
    },
    {
      title: "Implement",
      component: Implementation,
      description: "Execute your plan"
    }
  ];

  const updateFormData = (updates) => {
    const newData = { ...formData, ...updates };
    setFormData(newData);
    saveProgress(newData);
  };

  const handleNext = async () => {
    if (!validateCurrentStep()) {
      setError('Please complete all required fields');
      return;
    }

    // Save progress with completed step
    await saveProgress(formData, steps[currentStep].title);

    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
      setError('');
    } else {
      await handleComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      setError('');
    }
  };

  const validateCurrentStep = () => {
    switch (currentStep) {
      case 0: // Interview
        return formData.companyName || formData.currentValuation;
      case 1: // Company Stage
        return !!formData.companyStage;
      case 2: // Valuation
        return !!formData.currentValuation;
      case 3: // QSBS
        return formData.qsbsEligible !== null;
      default:
        return true;
    }
  };

  const handleComplete = async () => {
    setIsLoading(true);
    try {
      // Generate recommendations
      const response = await fetch(`${API.URL}/api/generate-trust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formData,
          trustType: 'recommendation',
          network: 'ethereum'
        })
      });

      if (response.ok) {
        const recommendations = await response.json();
        
        // Save final session with recommendations
        await fetch(`${API.URL}/api/founder/session/${sessionId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            formData,
            recommendations,
            completedStep: 'COMPLETED'
          })
        });

        // Notify parent window
        if (window.parent !== window) {
          window.parent.postMessage({
            type: 'heir-complete',
            sessionId,
            userId,
            formData,
            recommendations
          }, '*');
        }

        // Show completion message
        setCurrentStep(steps.length);
      }
    } catch (err) {
      console.error('Completion error:', err);
      setError('Failed to generate recommendations');
    } finally {
      setIsLoading(false);
    }
  };

  // Loading state
  if (isValidating) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '400px',
        padding: '2rem',
        background: customization.background || '#0a0a0a',
        color: customization.textColor || '#ffffff'
      }}>
        <Loader size={40} className="spin" style={{ marginBottom: '1rem' }} />
        <p>Validating access...</p>
      </div>
    );
  }

  // Invalid token state
  if (!isValid) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '400px',
        padding: '2rem',
        background: '#0a0a0a',
        color: '#ffffff'
      }}>
        <Lock size={48} style={{ marginBottom: '1rem', color: '#ff6b6b' }} />
        <h2 style={{ marginBottom: '0.5rem' }}>Access Denied</h2>
        <p style={{ opacity: 0.7 }}>{error || 'Invalid or expired access token'}</p>
      </div>
    );
  }

  // Completion state
  if (currentStep >= steps.length) {
    return (
      <div style={{
        padding: '3rem',
        textAlign: 'center',
        background: customization.background || '#0a0a0a',
        color: customization.textColor || '#ffffff',
        minHeight: '400px'
      }}>
        <CheckCircle size={64} color="#4caf50" style={{ marginBottom: '1.5rem' }} />
        <h2 style={{ marginBottom: '1rem', color: '#4caf50' }}>
          Estate Plan Complete!
        </h2>
        <p style={{ marginBottom: '2rem', opacity: 0.8 }}>
          Your personalized founder estate plan has been generated.
        </p>
        <div style={{
          background: 'rgba(76, 175, 80, 0.1)',
          border: '1px solid rgba(76, 175, 80, 0.3)',
          borderRadius: '12px',
          padding: '1.5rem',
          maxWidth: '400px',
          margin: '0 auto'
        }}>
          <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem' }}>
            <strong>Session ID:</strong> {sessionId}
          </p>
          <p style={{ margin: 0, fontSize: '0.9rem' }}>
            <strong>Potential Tax Savings:</strong> ${(formData.estimatedTaxSavings / 1000000).toFixed(1)}M
          </p>
        </div>
        <p style={{ marginTop: '2rem', fontSize: '0.85rem', opacity: 0.6 }}>
          You will receive a detailed report via email.
        </p>
      </div>
    );
  }

  const CurrentStepComponent = steps[currentStep].component;
  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <div style={{
      background: customization.background || '#0a0a0a',
      color: customization.textColor || '#ffffff',
      minHeight: '600px',
      fontFamily: customization.fontFamily || 'Inter, sans-serif'
    }}>
      {/* Header */}
      <div style={{
        padding: '1.5rem',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        background: 'rgba(0,0,0,0.3)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Shield size={24} color={customization.primaryColor || '#cfb53b'} />
          <div>
            <h3 style={{ margin: 0, fontSize: '1.25rem' }}>
              Founder Estate Planning
            </h3>
            <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.6 }}>
              Optimize your equity for maximum tax efficiency
            </p>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div style={{
        height: '4px',
        background: 'rgba(255,255,255,0.1)',
        position: 'relative'
      }}>
        <div style={{
          height: '100%',
          width: `${progress}%`,
          background: customization.primaryColor || '#cfb53b',
          transition: 'width 0.3s ease'
        }} />
      </div>

      {/* Step Info */}
      <div style={{
        padding: '1.5rem',
        background: 'rgba(255,255,255,0.02)',
        borderBottom: '1px solid rgba(255,255,255,0.1)'
      }}>
        <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '1.1rem' }}>
          Step {currentStep + 1} of {steps.length}: {steps[currentStep].title}
        </h4>
        <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.7 }}>
          {steps[currentStep].description}
        </p>
      </div>

      {/* Error Display */}
      {error && (
        <div style={{
          margin: '1rem 1.5rem',
          padding: '1rem',
          background: 'rgba(244, 67, 54, 0.1)',
          border: '1px solid rgba(244, 67, 54, 0.3)',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <AlertCircle size={18} color="#f44336" />
          <span style={{ fontSize: '0.9rem' }}>{error}</span>
        </div>
      )}

      {/* Step Component */}
      <div style={{ padding: '1.5rem' }}>
        <CurrentStepComponent
          formData={formData}
          updateFormData={updateFormData}
        />
      </div>

      {/* Navigation */}
      <div style={{
        padding: '1.5rem',
        borderTop: '1px solid rgba(255,255,255,0.1)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <button
          onClick={handleBack}
          disabled={currentStep === 0}
          style={{
            background: 'transparent',
            border: '1px solid rgba(255,255,255,0.2)',
            color: customization.textColor || '#ffffff',
            padding: '0.5rem 1rem',
            borderRadius: '6px',
            cursor: currentStep === 0 ? 'not-allowed' : 'pointer',
            opacity: currentStep === 0 ? 0.5 : 1,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          <ChevronLeft size={16} />
          Back
        </button>

        <span style={{ fontSize: '0.85rem', opacity: 0.6 }}>
          {Math.round(progress)}% Complete
        </span>

        <button
          onClick={handleNext}
          disabled={isLoading}
          style={{
            background: customization.primaryColor || '#cfb53b',
            color: customization.buttonTextColor || '#000000',
            border: 'none',
            padding: '0.5rem 1rem',
            borderRadius: '6px',
            fontWeight: 'bold',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            opacity: isLoading ? 0.7 : 1
          }}
        >
          {isLoading ? (
            <>
              <Loader size={16} className="spin" />
              Processing...
            </>
          ) : currentStep === steps.length - 1 ? (
            <>
              Complete
              <CheckCircle size={16} />
            </>
          ) : (
            <>
              Next
              <ChevronRight size={16} />
            </>
          )}
        </button>
      </div>

      {/* Styles */}
      <style jsx>{`
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default FounderEmbed;