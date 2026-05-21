import React from 'react';
import { ArrowLeft, ArrowRight, Save, CheckCircle } from 'lucide-react';

export default function WizardNavigation({
  currentStep,
  totalSteps,
  onPrevious,
  onNext,
  onSave,
  canProceed = true,
  isLastStep = false,
  isSaving = false,
  validationErrors = {},
  showSaveButton = true
}) {
  // Only check if CURRENT step has errors (not all steps)
  const currentStepHasError = validationErrors[currentStep] !== undefined;
  const totalErrorCount = Object.keys(validationErrors).length;
  const isFirstStep = currentStep === 1;

  return (
    <div className="wizard-nav-container">
      <div className="wizard-nav-left">
        {!isFirstStep && (
          <button
            className="wizard-btn wizard-btn-secondary"
            onClick={onPrevious}
            type="button"
          >
            <ArrowLeft size={16} />
            <span className="btn-text">Previous</span>
          </button>
        )}
      </div>

      <div className="wizard-nav-center">
        {currentStepHasError && (
          <div className="wizard-error-summary">
            <span className="error-icon">⚠️</span>
            <span className="error-text">Please complete this step to continue</span>
          </div>
        )}
      </div>

      <div className="wizard-nav-right">
        {showSaveButton && (
          <button
            className="wizard-btn wizard-btn-save"
            onClick={onSave}
            disabled={isSaving}
            type="button"
          >
            <Save size={16} />
            <span className="btn-text">{isSaving ? 'Saving...' : 'Save Draft'}</span>
          </button>
        )}

        {isLastStep ? (
          <button
            className={`wizard-btn wizard-btn-primary ${totalErrorCount > 0 || !canProceed ? 'disabled' : ''}`}
            onClick={onNext}
            disabled={totalErrorCount > 0 || !canProceed}
            type="submit"
          >
            <CheckCircle size={16} />
            <span className="btn-text">Complete Setup</span>
          </button>
        ) : (
          <button
            className={`wizard-btn wizard-btn-primary ${!canProceed ? 'disabled' : ''}`}
            onClick={onNext}
            disabled={!canProceed}
            type="button"
          >
            <span className="btn-text">Next</span>
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}