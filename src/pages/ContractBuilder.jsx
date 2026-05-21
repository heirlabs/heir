import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppKitAccount } from '@reown/appkit/react';
import { Save } from 'lucide-react';
import BlockchainSelection from '../components/wizard/BlockchainSelection';
import AssetInput from '../components/wizard/AssetInput';
import BeneficiaryManagement from '../components/wizard/BeneficiaryManagement';
import InheritanceTemplate from '../components/wizard/InheritanceTemplate';
import EstateInterview from '../components/wizard/EstateInterview';
import DeadMansSwitch from '../components/wizard/DeadMansSwitchV2';
import ReviewAndGenerate from '../components/wizard/ReviewAndGenerate';
import ContractReview from '../components/wizard/ContractReview';
import AutoSaveIndicator from '../components/wizard/AutoSaveIndicator';
import '../styles/ContractBuilder.css';
import { API } from '../config';
import { VaultService } from '../services/vault';
import ProgressIndicator from '../components/wizard/ProgressIndicator';
import WizardNavigation from '../components/wizard/WizardNavigation';
import { WizardValidationService } from '../services/wizardValidation';
import { useTheme } from '../providers/ThemeProvider';
import BackToDashboard from '../components/common/BackToDashboard';
import { useTutorial, TUTORIAL_TYPES } from '../components/tutorials/TutorialSystem';

const STEPS = [
  { id: 1, name: 'Blockchain', component: BlockchainSelection },
  { id: 2, name: 'Assets', component: AssetInput },
  { id: 3, name: 'Inheritance Rules', component: InheritanceTemplate },
  { id: 4, name: 'Heir Interview', component: EstateInterview },
  { id: 5, name: 'Beneficiary Details', component: BeneficiaryManagement },
  { id: 6, name: 'Dead Man\'s Switch', component: DeadMansSwitch },
  { id: 7, name: 'Review & Generate', component: ReviewAndGenerate },
];

function ContractBuilder({ onBackToDashboard, fromDashboard = false, isAuthenticated = false, profile = null, user = null, pin = null }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { address } = useAppKitAccount();
  const { theme } = useTheme();
  const { startTutorial, isTutorialCompleted } = useTutorial();

  const jurisdiction = searchParams.get('jurisdiction');
  const mode = searchParams.get('mode');

  // Initialize from passed state (Resume Draft) or defaults
  // Important: Merge saved state with defaults to ensure required fields are always set
  const savedFormData = location.state?.formData || {};
  const returnTo = location.state?.returnTo; // Get returnTo path for navigation
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    blockchain: savedFormData.blockchain || 'evm', // Default to EVM - validation requires this to be set
    evmChain: savedFormData.evmChain || 'ethereum', // Default EVM chain
    ownerAddress: savedFormData.ownerAddress || '',
    assets: savedFormData.assets || [],
    beneficiaries: savedFormData.beneficiaries || [],
    chatHistory: savedFormData.chatHistory || [], // Persist chat history
    inheritanceTemplate: savedFormData.inheritanceTemplate || null,
    deadMansSwitch: savedFormData.deadMansSwitch || null,
    jurisdiction: savedFormData.jurisdiction || jurisdiction || 'global',
    mode: savedFormData.mode || mode || 'secular',
    // Ownership config for optional multisig support
    ownership: savedFormData.ownership || { mode: 'single', signers: [], threshold: 1 },
    // Track if interview was explicitly skipped
    interviewSkipped: savedFormData.interviewSkipped || false,
  });

  // Warn if loading directly without a vault and not from authenticated dashboard
  // Also set user context when from dashboard
  useEffect(() => {
    // Set user context when from authenticated dashboard
    if (fromDashboard && isAuthenticated && user) {
      VaultService.setUser(user);
    }
    
    // Skip guest mode warning if accessed from authenticated dashboard
    if (fromDashboard && isAuthenticated) {
      return;
    }
    
    // Show guest mode warning only if no vault data and not from dashboard
    if (!location.state?.formData && !location.state?.vaultId) {
      setNotification({
        type: 'error',
        message: 'You are in Guest Mode. Your changes will not be saved unless you open a plan from the Dashboard.'
      });
      // Auto-dismiss warning after 8 seconds
      const timer = setTimeout(() => setNotification(null), 8000);
      return () => clearTimeout(timer);
    }
  }, [location.state, fromDashboard, isAuthenticated, profile]);
  
  // Start tutorial for new users
  useEffect(() => {
    // Start contract builder tutorial if user hasn't completed it and this is a new plan
    if (!isTutorialCompleted(TUTORIAL_TYPES.CONTRACT_BUILDER) && 
        !location.state?.formData && 
        fromDashboard && 
        isAuthenticated) {
      setTimeout(() => {
        startTutorial(TUTORIAL_TYPES.CONTRACT_BUILDER);
      }, 1500); // Give the page time to load
    }
  }, [fromDashboard, isAuthenticated, location.state, startTutorial, isTutorialCompleted]);
  const [generatedContract, setGeneratedContract] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [completedSteps, setCompletedSteps] = useState([]);
  const [notification, setNotification] = useState(null); // { type: 'error'|'success', message: string }

  // Ref to prevent double-save operations
  const saveInProgressRef = React.useRef(false);
  const autoSaveTimeoutRef = useRef(null);

  // Update form data when URL params change (only if not loaded from draft)
  useEffect(() => {
    if (!location.state?.formData) {
      if (jurisdiction) {
        setFormData(prev => ({ ...prev, jurisdiction }));
      }
      if (mode) {
        setFormData(prev => ({ ...prev, mode }));
      }
    }
  }, [jurisdiction, mode, location.state]);

  const updateFormData = useCallback((field, value) => {
    setFormData(prev => {
      const newFormData = {
        ...prev,
        [field]: value
      };
      // Update validation and completed steps
      updateValidationState(newFormData);
      return newFormData;
    });
  }, []);

  const updateValidationState = (data = formData) => {
    try {
      const errors = WizardValidationService.getAllValidationErrors(data);
      const completed = WizardValidationService.getCompletedSteps(data);

      setValidationErrors(errors);
      setCompletedSteps(completed);
    } catch (error) {
      console.error('Error in updateValidationState:', error);
      setValidationErrors({});
      setCompletedSteps([]);
    }
  };

  // Update validation when formData changes
  useEffect(() => {
    try {
      updateValidationState();
    } catch (error) {
      console.error('Validation error:', error);
      setValidationErrors({});
      setCompletedSteps([]);
    }
  }, [formData]);

  // Cleanup auto-save timeout on unmount
  useEffect(() => {
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, []);

  const autoSave = useCallback(async () => {
    console.log('[AutoSave] Starting auto-save check...');
    
    const sessionUser = VaultService.user;
    console.log('[AutoSave] Session check:', sessionUser ? 'authenticated' : 'not authenticated');
    if (!sessionUser) {
      console.log('[AutoSave] Skipping - no session (will save to localStorage as fallback)');
      // Store to localStorage as fallback for unauthenticated users
      try {
        localStorage.setItem('heir_draft_backup', JSON.stringify({
          formData,
          timestamp: Date.now(),
          autoSaved: true
        }));
        console.log('[AutoSave] Saved draft to localStorage as fallback');
      } catch (err) {
        console.warn('[AutoSave] Failed to save to localStorage:', err);
      }
      return;
    }

    const storedPin = pin || sessionStorage.getItem('vault_pin');
    if (!storedPin) {
      console.log('[AutoSave] No PIN available - falling back to localStorage');
      try {
        localStorage.setItem('heir_draft_backup', JSON.stringify({
          formData,
          timestamp: Date.now(),
          autoSaved: true
        }));
      } catch (err) {
        console.warn('[AutoSave] Failed to save to localStorage:', err);
      }
      return;
    }

    const vaultId = location.state?.vaultId;
    
    // Prevent concurrent auto-saves
    if (isAutoSaving || saveInProgressRef.current) {
      console.log('[AutoSave] Skipping - save already in progress');
      return;
    }

    console.log('[AutoSave] Conditions met, starting save...');
    setIsAutoSaving(true);
    
    // Add a small delay to ensure animation is visible
    await new Promise(resolve => setTimeout(resolve, 300));
    
    try {
      const vaultName = location.state?.vaultName || `Draft - ${formData.jurisdiction || 'Global'}`;
      
      if (vaultId) {
        // Update existing vault
        console.log('[AutoSave] Updating existing vault:', vaultId);
        await VaultService.saveVault(formData, storedPin, vaultId, vaultName);
      } else {
        // Create new vault
        console.log('[AutoSave] Creating new vault');
        const result = await VaultService.createVault(formData, storedPin, vaultName);
        // Update location state with new vault ID for future auto-saves
        window.history.replaceState({
          ...location.state,
          vaultId: result.id,
          vaultName
        }, '', window.location.pathname + window.location.search);
      }
      
      console.log('[AutoSave] Save successful');
      // Keep indicator visible for a moment to show success
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (err) {
      console.error('[AutoSave] Save failed:', err);
      
      // Only show notification for unexpected errors, not authentication issues
      if (!err.message.includes('PIN') && !err.message.includes('authentication') && !err.message.includes('stable ID')) {
        setNotification({
          type: 'error',
          message: 'Auto-save failed: Your changes are saved locally. Use "Save Draft" to save to your vault.'
        });
        setTimeout(() => setNotification(null), 5000);
      }
    } finally {
      setIsAutoSaving(false);
      console.log('[AutoSave] Auto-save complete');
    }
  }, [formData, pin, location.state?.vaultId, location.state?.vaultName]);

  // Debounced auto-save when formData changes
  useEffect(() => {
    // Skip auto-save if already in progress
    if (isAutoSaving || saveInProgressRef.current) {
      return;
    }

    // Clear any existing timeout
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }

    // Set a new timeout for debounced auto-save (5 seconds after last change)
    // Increased to reduce unnecessary saves during active editing
    autoSaveTimeoutRef.current = setTimeout(() => {
      console.log('[AutoSave] Debounced auto-save triggered after user changes');
      autoSave();
    }, 5000);

    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, [formData, autoSave, isAutoSaving]);

  const nextStep = useCallback(async () => {
    try {
      console.log('nextStep called, currentStep:', currentStep, 'formData:', formData);
      
      // Always use current formData from state - never accept parameters from onClick
      const dataToValidate = formData;

      const validation = WizardValidationService.validateStep(currentStep, dataToValidate);
      console.log('Validation result:', validation);

      if (!validation.isValid) {
        const errorMessage = validation.errors?.join(', ') || 'Please complete all required fields';
        console.log('Validation failed:', errorMessage);
        setNotification({ type: 'error', message: errorMessage });
        // Auto-dismiss validation errors after 5 seconds
        setTimeout(() => setNotification(null), 5000);
        return;
      }

      if (currentStep < STEPS.length) {
        console.log('Advancing to step:', currentStep + 1);
        setCurrentStep(currentStep + 1);
        // Clear any previous error notifications on successful navigation
        setNotification(null);
        
        // Skip auto-save during rapid navigation
        // Auto-save will trigger naturally from formData changes
      }
    } catch (error) {
      console.error('Error in nextStep:', error);
      setNotification({ type: 'error', message: 'An error occurred. Please check your input and try again.' });
      setTimeout(() => setNotification(null), 5000);
    }
  }, [currentStep, formData]);

  const prevStep = useCallback(() => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  }, [currentStep]);

  const handleSaveDraft = async (navigateToDashboard = false) => {
    // Guard against double-clicks and concurrent saves
    if (isSaving || saveInProgressRef.current) return;

    // Check for user session - use VaultService.user or user from dashboard
    const sessionUser = VaultService.user || (fromDashboard && user ? user : null);
    if (!sessionUser) {
      setNotification({ type: 'error', message: "Please log in to save drafts. Go to Dashboard → Login." });
      // Auto-dismiss after 5 seconds for error messages
      setTimeout(() => setNotification(null), 5000);
      return;
    }

    let userPin = pin || sessionStorage.getItem('vault_pin') || '';
    if (!userPin) {
      userPin = prompt("Enter your 4-digit PIN to save draft:");
    }
    if (!userPin) return;
    if (userPin.length !== 4 || !/^\d{4}$/.test(userPin)) {
      setNotification({ type: 'error', message: "Invalid PIN. Must be 4 digits." });
      setTimeout(() => setNotification(null), 5000);
      return;
    }

    // Store PIN in sessionStorage for auto-save
    sessionStorage.setItem('vault_pin', userPin);

    saveInProgressRef.current = true;
    setIsSaving(true);
    try {
      const vaultId = location.state?.vaultId;
      const vaultName = location.state?.vaultName || `Draft - ${formData.jurisdiction || 'Global'}`;

      if (vaultId) {
        // Update existing vault
        await VaultService.saveVault(formData, userPin, vaultId, vaultName);
        setNotification({ type: 'success', message: "Draft updated successfully." });
      } else {
        // Create new vault
        const result = await VaultService.createVault(formData, userPin, vaultName);
        setNotification({ type: 'success', message: "Draft saved successfully." });

        // Update location state with new vault ID so subsequent saves update instead of create
        navigate(location.pathname + location.search, {
          state: { ...location.state, vaultId: result.id, vaultName },
          replace: true
        });
      }

      // Navigate to dashboard if requested (e.g., from deployment page)
      if (navigateToDashboard) {
        setTimeout(() => navigate(returnTo || '/estate'), 1000);
      }
    } catch (err) {
      console.error("Save failed:", err);
      setNotification({ type: 'error', message: err.message || "Failed to save draft. Check your PIN." });
      setTimeout(() => setNotification(null), 5000);
    } finally {
      setIsSaving(false);
      saveInProgressRef.current = false;
    }
  };

  const generateContract = useCallback(async () => {
    setIsGenerating(true);
    try {
      // Clean up formData before sending - convert null percentages to undefined for auto-share templates
      const cleanedFormData = {
        ...formData,
        beneficiaries: formData.beneficiaries.map(beneficiary => {
          const cleaned = { ...beneficiary };
          // If percentage is null, remove it (undefined) so Zod validator accepts it
          if (cleaned.percentage === null) {
            delete cleaned.percentage;
          }
          return cleaned;
        })
      };

      // #region agent log
      console.log('[DEBUG][A,B] frontend-sending:', JSON.stringify({blockchain:cleanedFormData.blockchain,ownerAddress:cleanedFormData.ownerAddress?.slice(0,20),beneficiaries:cleanedFormData.beneficiaries?.map(b=>({name:b.name,hasAddress:!!b.address,address:b.address?.slice(0,15),relationship:b.relationship,percentage:b.percentage})),inheritanceTemplate:cleanedFormData.inheritanceTemplate,deadMansSwitch:cleanedFormData.deadMansSwitch,jurisdiction:cleanedFormData.jurisdiction}));
      // #endregion

      const response = await fetch(API.GENERATE, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(cleanedFormData),
      });

      if (!response.ok) {
        const error = await response.json();
        // #region agent log
        console.log('[DEBUG][FRONTEND] error-response:', JSON.stringify({status:response.status,error:error}));
        // #endregion
        throw new Error(error.error || 'Failed to generate contract');
      }

      const result = await response.json();
      // #region agent log
      console.log('[DEBUG][SUCCESS] frontend-success:', JSON.stringify({hasCode:!!result.contractCode,hasCompiled:!!result.compiled,success:result.success}));
      // #endregion
      setGeneratedContract(result);
      setCurrentStep(8); // Move to review step
    } catch (error) {
      console.error('Error generating contract:', error);
      setNotification({ type: 'error', message: error.message });
    } finally {
      setIsGenerating(false);
    }
  }, [formData, jurisdiction, mode, address]);

  const CurrentComponent = STEPS[currentStep - 1]?.component;

  return (
    <div className="contract-builder">
      <div className="builder-container">
        {/* Back Navigation */}
        <BackToDashboard 
          onBackToDashboard={onBackToDashboard} 
          fallbackNavigate={navigate}
          section="builder"
          style={{ position: 'absolute', top: '1rem', left: '1rem', zIndex: 10 }}
        />
        
        {/* Auto-save Indicator */}
        <AutoSaveIndicator isSaving={isAutoSaving} />

        {/* Notification Toast */}
        <AnimatePresence>
          {notification && (
            <motion.div
              initial={{ opacity: 0, y: -50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -50, scale: 0.9 }}
              transition={{ type: 'spring', damping: 20 }}
              style={{
                position: 'fixed',
                top: '2rem',
                left: '50%',
                transform: 'translateX(-50%)',
                padding: '1.25rem 2rem',
                background: notification.type === 'error' ? 'var(--color-error)' : 'var(--color-success)',
                borderRadius: '12px',
                color: 'white',
                zIndex: 9999,
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                boxShadow: theme === 'dark' ? '0 8px 32px rgba(0,0,0,0.4)' : '0 8px 32px rgba(0,0,0,0.15)',
                border: notification.type === 'error' 
                  ? (theme === 'dark' ? '2px solid #fca5a5' : '2px solid #ef4444') 
                  : (theme === 'dark' ? '2px solid #86efac' : '2px solid #22c55e'),
                fontWeight: '500',
                fontSize: '1rem',
                maxWidth: '90vw'
              }}
            >
              <span>{notification.type === 'error' ? '⚠️' : '✓'}</span>
              <span>{notification.message}</span>
              <button
                onClick={() => setNotification(null)}
                style={{
                  background: theme === 'dark' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)',
                  border: 'none',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: '1.2rem',
                  borderRadius: '50%',
                  width: '28px',
                  height: '28px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                ×
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header with jurisdiction and mode info */}
        <div className="builder-header">
          <h1
            className="header-title"
            onClick={() => navigate(-1)}
          >
            ← HEIR Contract Builder
          </h1>
          <div className="header-controls">
            <div className="header-badges">
              {formData.jurisdiction && (
                <span className="header-badge">
                  📍 {formData.jurisdiction.toUpperCase()}
                </span>
              )}
              {formData.mode && (
                <span className="header-badge">
                  ⚖️ {formData.mode.charAt(0).toUpperCase() + formData.mode.slice(1)}
                </span>
              )}
            </div>

            <button
              onClick={handleSaveDraft}
              disabled={isSaving}
              title="Save Draft to Encrypted Vault"
              className="save-draft-btn"
            >
              <Save size={20} />
              {isSaving ? 'Saving...' : 'Save Draft'}
            </button>
          </div>
        </div>

        {/* Enhanced Progress Indicator */}
        <ProgressIndicator
          steps={STEPS}
          currentStep={currentStep}
          completedSteps={completedSteps}
          validationErrors={validationErrors}
          onStepClick={(stepId) => setCurrentStep(stepId)}
        />

        {/* Step Content */}
        <div className="step-content-container">
          <div className="step-content">
            <AnimatePresence mode="wait">
              {currentStep === 8 ? (
                <motion.div
                  key="review"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <ContractReview
                    contract={generatedContract}
                    formData={formData}
                    onBack={() => setCurrentStep(7)}
                    onSaveDraft={() => handleSaveDraft(true)}
                    isSaving={isSaving}
                  />
                </motion.div>
              ) : CurrentComponent ? (
                <motion.div
                  key={currentStep}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <CurrentComponent
                    formData={formData}
                    updateFormData={updateFormData}
                    nextStep={nextStep}
                    prevStep={prevStep}
                    generateContract={generateContract}
                    isGenerating={isGenerating}
                    onJumpToStep={(stepId) => setCurrentStep(stepId)}
                  />
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          {/* Enhanced Navigation */}
          {currentStep !== 8 && (
            <WizardNavigation
              currentStep={currentStep}
              totalSteps={STEPS.length}
              onPrevious={prevStep}
              onNext={nextStep}
              onSave={handleSaveDraft}
              canProceed={WizardValidationService.canProceedToStep(currentStep, formData)}
              isLastStep={currentStep === STEPS.length}
              isSaving={isSaving}
              validationErrors={validationErrors}
              showSaveButton={true}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default ContractBuilder;
