import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { VaultService } from '../services/vault';
import { API } from '../config';
import AgentSelector from '../components/swarm/AgentSelector';
import SwarmDesigner from '../components/swarm/SwarmDesigner';
import BrandingPanel from '../components/swarm/BrandingPanel';
import ExportPanel from '../components/swarm/ExportPanel';
import './SwarmBuilder.css';

/**
 * SwarmBuilder - User interface for creating custom AI advisor swarms
 * Allows lawyers and professionals to build, customize, and export their own swarms
 */
const SwarmBuilder = () => {
  const navigate = useNavigate();
  const { id: swarmId } = useParams();
  const { user, isAuthenticated, loading: authLoading } = useAuth({ redirect: false });
  const [currentStep, setCurrentStep] = useState(0);
  const [availableAgents, setAvailableAgents] = useState([]);
  const [swarmConfig, setSwarmConfig] = useState({
    id: null,
    name: 'My Custom Swarm',
    description: 'Professional AI advisor swarm',
    selectedAgents: [],
    leadAgent: null,
    layout: {
      type: 'grid',
      columns: 4,
      theme: 'professional'
    },
    branding: {
      firmName: '',
      logo: null,
      primaryColor: '#6366f1',
      accentColor: '#8b5cf6',
      welcomeMessage: 'Welcome to our AI advisory team. How can we assist you today?',
      disclaimer: 'Our AI advisors provide educational guidance only. Always consult licensed professionals.',
      hideHeader: false,
      hideFooter: false
    },
    settings: {
      allowDelegation: true,
      sessionPersistence: true,
      analyticsEnabled: true
    }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const steps = [
    { id: 'agents', title: 'Select Agents', description: 'Choose AI advisors for your swarm' },
    { id: 'design', title: 'Design Layout', description: 'Customize the visual appearance' },
    { id: 'branding', title: 'Add Branding', description: 'Apply your firm\'s branding' },
    { id: 'export', title: 'Export & Embed', description: 'Get embedding code for your website' }
  ];

  // Load available agents on component mount
  useEffect(() => {
    fetchAvailableAgents();
    
    // If editing existing swarm, load configuration
    if (swarmId) {
      loadSwarmConfiguration(swarmId);
    }
  }, [swarmId]);

  const fetchAvailableAgents = async () => {
    try {
      const response = await fetch(`${API.URL}/api/swarm/agents`);
      const data = await response.json();
      
      if (data.success) {
        setAvailableAgents(data.data.agents);
      } else {
        throw new Error('Failed to load agents');
      }
    } catch (err) {
      setError('Failed to load available agents');
      console.error('Error fetching agents:', err);
    }
  };

  const loadSwarmConfiguration = async (id) => {
    setLoading(true);
    try {
      const response = await fetch(`${API.URL}/api/swarm/builder/${id}`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setSwarmConfig(data.data);
      } else {
        throw new Error('Failed to load swarm configuration');
      }
    } catch (err) {
      setError('Failed to load swarm configuration');
      console.error('Error loading swarm:', err);
    } finally {
      setLoading(false);
    }
  };

  const saveSwarmConfiguration = async () => {
    // Check authentication first
    if (!isAuthenticated) {
      setError('Please log in to save your swarm configuration');
      return false;
    }

    // Validate configuration before saving
    if (!swarmConfig.selectedAgents || swarmConfig.selectedAgents.length === 0) {
      setError('Please select at least one agent before saving');
      return false;
    }

    setLoading(true);
    setError(null);
    
    try {
      const url = swarmConfig.id 
        ? `${API.URL}/api/swarm/builder/${swarmConfig.id}`
        : `${API.URL}/api/swarm/builder/create`;
      
      const method = swarmConfig.id ? 'PUT' : 'POST';
      
      const { name, description, selectedAgents, leadAgent, layout, branding, settings, category, tags } = swarmConfig;
      const payload = { name, description, selectedAgents, leadAgent, layout, branding, settings, category, tags };

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...VaultService.getAuthHeader()
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSwarmConfig(prev => ({ ...prev, id: data.data.id }));
        
        // Update URL if this was a new swarm
        if (!swarmId && data.data.id) {
          navigate(`/swarm/builder/${data.data.id}`, { replace: true });
        }
        
        return true;
      } else {
        const errorMessage = data.error || `HTTP ${response.status}: Failed to save swarm configuration`;
        throw new Error(errorMessage);
      }
    } catch (err) {
      const errorMessage = err.message || 'Network error occurred while saving';
      setError(`Save failed: ${errorMessage}`);
      console.error('Error saving swarm:', err);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const updateSwarmConfig = (updates) => {
    setSwarmConfig(prev => ({
      ...prev,
      ...updates
    }));
  };

  const handleNextStep = async () => {
    // Save before moving to next step
    if (currentStep < steps.length - 1) {
      const saved = await saveSwarmConfiguration();
      if (saved) {
        setCurrentStep(prev => prev + 1);
      }
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const renderCurrentStep = () => {
    const currentStepData = steps[currentStep];
    
    switch (currentStepData.id) {
      case 'agents':
        return (
          <AgentSelector
            availableAgents={availableAgents}
            selectedAgents={swarmConfig.selectedAgents}
            leadAgent={swarmConfig.leadAgent}
            onAgentSelect={(agents) => updateSwarmConfig({ selectedAgents: agents })}
            onLeadAgentSelect={(leadAgent) => updateSwarmConfig({ leadAgent })}
          />
        );
      
      case 'design':
        return (
          <SwarmDesigner
            layout={swarmConfig.layout}
            selectedAgents={swarmConfig.selectedAgents}
            onLayoutUpdate={(layout) => updateSwarmConfig({ layout })}
          />
        );
      
      case 'branding':
        return (
          <BrandingPanel
            branding={swarmConfig.branding}
            onBrandingUpdate={(branding) => updateSwarmConfig({ branding })}
          />
        );
      
      case 'export':
        return (
          <ExportPanel
            swarmConfig={swarmConfig}
            onSave={saveSwarmConfiguration}
          />
        );
      
      default:
        return <div>Unknown step</div>;
    }
  };

  if (loading && !swarmConfig.id) {
    return (
      <div className="swarm-builder-loading">
        <div className="swarm-builder-spinner" />
        <p>Loading swarm builder...</p>
      </div>
    );
  }

  // Show loading state during auth check
  if (authLoading) {
    return (
      <div className="swarm-builder-container">
        <div className="swarm-builder-center-message">
          <div className="swarm-builder-spinner"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  // Allow access to swarm builder even without authentication
  // Authentication will be required only when saving

  return (
    <div className="swarm-builder-container">
      {/* Header */}
      <header className="swarm-builder-header">
        <div className="swarm-builder-header-left">
          <button
            onClick={() => navigate('/swarm')}
            className="swarm-builder-back-button"
          >
            ← Back to Swarm
          </button>
          <div>
            <h1 className="swarm-builder-title">Swarm Builder</h1>
            <p className="swarm-builder-subtitle">
              {swarmId ? 'Edit' : 'Create'} your custom AI advisor team
            </p>
          </div>
        </div>
        <div className="swarm-builder-header-right">
          <button
            onClick={saveSwarmConfiguration}
            className="swarm-builder-save-button"
            disabled={loading}
          >
            {loading ? 'Saving...' : 'Save'}
          </button>
        </div>
      </header>

      {/* Progress Steps */}
      <div className="swarm-builder-steps-container">
        <div className="swarm-builder-steps-list">
          {steps.map((step, index) => (
            <div
              key={step.id}
              className={`swarm-builder-step-item ${
                index === currentStep ? 'active' : ''
              } ${
                index < currentStep ? 'completed' : ''
              }`}
              onClick={() => setCurrentStep(index)}
            >
              <div className="swarm-builder-step-number">
                {index < currentStep ? '✓' : index + 1}
              </div>
              <div className="swarm-builder-step-info">
                <div className="swarm-builder-step-title">{step.title}</div>
                <div className="swarm-builder-step-description">{step.description}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="swarm-builder-error">
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)} className="swarm-builder-error-close">×</button>
        </div>
      )}

      {/* Main Content */}
      <main className="swarm-builder-main">
        <div className="swarm-builder-content">
          {renderCurrentStep()}
        </div>
      </main>

      {/* Footer Actions */}
      <footer className="swarm-builder-footer">
        <div className="swarm-builder-footer-actions">
          <button
            onClick={handlePrevStep}
            style={styles.secondaryButton}
            disabled={currentStep === 0}
          >
            ← Previous
          </button>
          <button
            onClick={handleNextStep}
            style={styles.primaryButton}
            disabled={currentStep === steps.length - 1 || loading}
          >
            {currentStep === steps.length - 1 ? 'Complete' : 'Next →'}
          </button>
        </div>
      </footer>
    </div>
  );
};

const styles = {
  container: {
    minHeight: '100vh',
    background: 'var(--color-bg)',
    color: 'var(--color-text)',
    display: 'flex',
    flexDirection: 'column'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1.5rem 2rem',
    borderBottom: '1px solid var(--color-border)',
    background: 'var(--color-bg-secondary)'
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem'
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem'
  },
  backButton: {
    padding: '0.5rem 1rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.5rem',
    color: 'var(--color-text)',
    cursor: 'pointer',
    fontSize: '0.875rem',
    fontWeight: '500',
    transition: 'all 0.2s'
  },
  title: {
    margin: 0,
    fontSize: '1.5rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  subtitle: {
    margin: 0,
    fontSize: '0.875rem',
    color: 'var(--color-text-muted)'
  },
  saveButton: {
    padding: '0.5rem 1rem',
    background: 'var(--color-accent)',
    border: 'none',
    borderRadius: '0.5rem',
    color: 'white',
    cursor: 'pointer',
    fontSize: '0.875rem',
    fontWeight: '500',
    transition: 'all 0.2s'
  },
  stepsContainer: {
    padding: '1.5rem 2rem',
    borderBottom: '1px solid var(--color-border)',
    background: 'var(--color-bg)'
  },
  stepsList: {
    display: 'flex',
    gap: '2rem',
    maxWidth: '1200px',
    margin: '0 auto'
  },
  stepItem: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem',
    borderRadius: '0.5rem',
    cursor: 'pointer',
    transition: 'all 0.2s',
    border: '1px solid transparent'
  },
  stepItemActive: {
    background: 'rgba(99, 102, 241, 0.1)',
    borderColor: 'var(--color-accent)'
  },
  stepItemCompleted: {
    background: 'rgba(34, 197, 94, 0.1)',
    borderColor: 'rgba(34, 197, 94, 0.3)'
  },
  stepNumber: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    background: 'var(--color-surface)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.875rem',
    fontWeight: '600',
    color: 'var(--color-text)'
  },
  stepInfo: {
    flex: 1
  },
  stepTitle: {
    fontSize: '0.875rem',
    fontWeight: '600',
    marginBottom: '0.25rem'
  },
  stepDescription: {
    fontSize: '0.75rem',
    color: 'var(--color-text-muted)'
  },
  error: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1rem 2rem',
    background: 'rgba(239, 68, 68, 0.1)',
    borderBottom: '1px solid rgba(239, 68, 68, 0.3)',
    color: '#f87171'
  },
  errorClose: {
    background: 'none',
    border: 'none',
    color: '#f87171',
    cursor: 'pointer',
    fontSize: '1.25rem',
    padding: '0.25rem'
  },
  main: {
    flex: 1,
    display: 'flex',
    justifyContent: 'center',
    padding: '2rem'
  },
  content: {
    width: '100%',
    maxWidth: '1200px'
  },
  footer: {
    padding: '1.5rem 2rem',
    borderTop: '1px solid var(--color-border)',
    background: 'var(--color-bg-secondary)'
  },
  footerActions: {
    display: 'flex',
    justifyContent: 'space-between',
    maxWidth: '1200px',
    margin: '0 auto'
  },
  primaryButton: {
    padding: '0.75rem 1.5rem',
    background: 'var(--color-accent)',
    border: 'none',
    borderRadius: '0.5rem',
    color: 'white',
    cursor: 'pointer',
    fontSize: '0.875rem',
    fontWeight: '500',
    transition: 'all 0.2s'
  },
  secondaryButton: {
    padding: '0.75rem 1.5rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.5rem',
    color: 'var(--color-text)',
    cursor: 'pointer',
    fontSize: '0.875rem',
    fontWeight: '500',
    transition: 'all 0.2s'
  },
  loading: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    gap: '1rem'
  },
  spinner: {
    width: '32px',
    height: '32px',
    border: '3px solid var(--color-border)',
    borderTop: '3px solid var(--color-accent)',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  centerMessage: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '60vh',
    textAlign: 'center',
    gap: '1rem'
  },
  loginButton: {
    padding: '0.75rem 1.5rem',
    background: 'var(--color-accent)',
    color: 'white',
    border: 'none',
    borderRadius: '0.5rem',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: '500',
    transition: 'all 0.2s ease',
    '&:hover': {
      background: 'var(--color-accent-dark)',
      transform: 'translateY(-1px)'
    }
  }
};

export default SwarmBuilder;