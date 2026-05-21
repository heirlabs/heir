import React, { useState, useEffect } from 'react';
import { Check, ChevronRight, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';

export default function ProgressIndicator({ 
  steps, 
  currentStep, 
  completedSteps = [], 
  validationErrors = {},
  onStepClick = null 
}) {
  const [isMobile, setIsMobile] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const getStepStatus = (step) => {
    if (completedSteps.includes(step.id)) return 'completed';
    if (step.id === currentStep) return 'current';
    if (validationErrors[step.id]) return 'error';
    if (step.id < currentStep) return 'visited';
    return 'pending';
  };

  const getStepIcon = (step) => {
    const status = getStepStatus(step);
    
    switch (status) {
      case 'completed':
        return <Check size={16} />;
      case 'error':
        return <AlertCircle size={16} />;
      default:
        return <span className="step-number">{step.id}</span>;
    }
  };

  return (
    <div style={{
      ...styles.container,
      padding: isMobile ? '16px' : '24px'
    }}>
      {/* Mobile Header / Accordion Toggle */}
      {isMobile && (
        <div 
          onClick={() => setIsExpanded(!isExpanded)}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
            cursor: 'pointer'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '12px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Step {currentStep} of {steps.length}
            </span>
            <span style={{ fontWeight: '600', color: '#111827', fontSize: '16px' }}>
              {steps.find(s => s.id === currentStep)?.name}
            </span>
          </div>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            backgroundColor: '#f3f4f6',
            color: '#6b7280'
          }}>
            {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </div>
        </div>
      )}

      <div style={styles.progressBar}>
        <div 
          style={{
            ...styles.progressFill,
            width: `${((currentStep - 1) / (steps.length - 1)) * 100}%`
          }}
        />
      </div>
      
      {(!isMobile || isExpanded) && (
        <div style={{
          ...styles.steps,
          flexDirection: isMobile ? 'column' : 'row',
          gap: isMobile ? '12px' : '12px'
        }}>
          {steps.map((step, index) => {
            const status = getStepStatus(step);
            const isLastStep = index === steps.length - 1;
            
            const isClickable = onStepClick && (status === 'completed' || status === 'visited' || status === 'error' || step.id <= currentStep);
            
            return (
              <React.Fragment key={step.id}>
                <div 
                  className={`step-item step-${status}`}
                  onClick={() => isClickable && onStepClick(step.id)}
                  style={{
                    ...styles.stepItem,
                    ...styles[`step${status.charAt(0).toUpperCase() + status.slice(1)}`],
                    width: isMobile ? '100%' : 'auto',
                    minWidth: isMobile ? 'auto' : '120px',
                    cursor: isClickable ? 'pointer' : 'default'
                  }}
                  title={isClickable ? `Go to ${step.name}` : ''}
                >
                  <div style={styles.stepIconContainer}>
                    {getStepIcon(step)}
                  </div>
                  <div style={styles.stepContent}>
                    <div style={styles.stepName}>{step.name}</div>
                    {status === 'error' && validationErrors[step.id] && (
                      <div style={styles.errorMessage}>
                        {validationErrors[step.id]}
                      </div>
                    )}
                    {status === 'completed' && (
                      <div style={styles.completedMessage}>Completed ✓</div>
                    )}
                    {status === 'current' && (
                      <div style={styles.currentMessage}>In progress...</div>
                    )}
                  </div>
                </div>
                
                {!isLastStep && !isMobile && (
                  <ChevronRight 
                    size={16} 
                    style={styles.separator}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}
      
      {!isMobile && (
        <div style={styles.summary}>
          <span style={styles.summaryText}>
            Step {currentStep} of {steps.length}: {steps.find(s => s.id === currentStep)?.name}
          </span>
          <span style={styles.completionText}>
            {completedSteps.length}/{steps.length} completed
          </span>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: '12px',
    marginBottom: '24px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
  },
  progressBar: {
    height: '4px',
    backgroundColor: '#f3f4f6',
    borderRadius: '2px',
    marginBottom: '20px',
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10b981',
    transition: 'width 0.3s ease-in-out',
    borderRadius: '2px'
  },
  steps: {
    display: 'flex',
    alignItems: 'flex-start',
    marginBottom: '16px',
    flexWrap: 'wrap'
  },
  stepItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 12px',
    borderRadius: '8px',
    transition: 'all 0.2s ease',
    fontSize: '14px'
  },
  stepIconContainer: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '12px',
    fontWeight: '600',
    flexShrink: 0
  },
  stepContent: {
    flex: 1
  },
  stepName: {
    fontWeight: '500',
    lineHeight: '1.2'
  },
  errorMessage: {
    fontSize: '11px',
    color: '#ef4444',
    marginTop: '2px'
  },
  completedMessage: {
    fontSize: '11px',
    color: '#10b981',
    marginTop: '2px'
  },
  currentMessage: {
    fontSize: '11px',
    color: '#3b82f6',
    marginTop: '2px'
  },
  stepPending: {
    backgroundColor: '#f9fafb',
    color: '#6b7280'
  },
  stepCurrent: {
    backgroundColor: '#dbeafe',
    color: '#1d4ed8'
  },
  stepCompleted: {
    backgroundColor: '#d1fae5',
    color: '#065f46'
  },
  stepError: {
    backgroundColor: '#fee2e2',
    color: '#dc2626'
  },
  stepVisited: {
    backgroundColor: '#f3f4f6',
    color: '#374151'
  },
  separator: {
    color: '#d1d5db',
    flexShrink: 0
  },
  summary: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: '16px',
    borderTop: '1px solid #f3f4f6',
    fontSize: '14px'
  },
  summaryText: {
    fontWeight: '500',
    color: '#374151'
  },
  completionText: {
    color: '#6b7280',
    fontSize: '13px'
  }
};

// CSS for step status
const stepStyles = `
  .step-pending .step-number {
    background-color: #e5e7eb;
    color: #6b7280;
  }
  
  .step-current .step-number {
    background-color: #3b82f6;
    color: white;
  }
  
  .step-completed .step-icon {
    background-color: #10b981;
    color: white;
  }
  
  .step-error .step-icon {
    background-color: #ef4444;
    color: white;
  }
  
  .step-visited .step-number {
    background-color: #9ca3af;
    color: white;
  }
`;

// Inject CSS
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style');
  styleSheet.type = 'text/css';
  styleSheet.innerText = stepStyles;
  if (!document.head.querySelector('[data-progress-indicator]')) {
    styleSheet.setAttribute('data-progress-indicator', 'true');
    document.head.appendChild(styleSheet);
  }
}