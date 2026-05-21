import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import ThemeToggle from '../../components/common/ThemeToggle';
import {
  Award,
  Users,
  DollarSign,
  BookOpen,
  Shield,
  Target,
  Briefcase,
  FileText,
  MessageSquare,
  ChevronRight,
  ChevronLeft,
  Check,
  Upload,
  Globe,
  Phone,
  Mail,
  Building,
  Calendar,
  Link2,
  Camera,
  AlertCircle,
  Loader2,
  Play,
  Settings,
  CreditCard,
  UserCheck,
  GraduationCap,
  Rocket,
  TrendingUp,
  Calculator,
  Trophy
} from 'lucide-react';
import { API } from '../../config';
import '../../styles/themes.css';
import './ProfessionalOnboarding.css';

const GOLD = '#cfb53b';

const ONBOARDING_STEPS = [
  {
    id: 'welcome',
    title: 'Welcome to HEIR Professional',
    icon: <Award size={32} />,
    description: 'Join our network of verified inheritance professionals'
  },
  {
    id: 'credentials',
    title: 'Professional Credentials',
    icon: <Shield size={32} />,
    description: 'Verify your professional licenses and certifications'
  },
  {
    id: 'profile',
    title: 'Build Your Profile',
    icon: <UserCheck size={32} />,
    description: 'Create your professional profile for clients'
  },
  {
    id: 'training',
    title: 'Complete Training',
    icon: <GraduationCap size={32} />,
    description: 'Learn to use our platform effectively'
  },
  {
    id: 'payment',
    title: 'Payment Setup',
    icon: <CreditCard size={32} />,
    description: 'Configure your earnings and payment preferences'
  },
  {
    id: 'launch',
    title: 'Ready to Launch',
    icon: <Rocket size={32} />,
    description: 'Start serving clients and earning commissions'
  }
];

export default function ProfessionalOnboarding() {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentStep, setCurrentStep] = useState(0);
  
  // Get persona from state or query params (passed from landing page)
  const persona = location.state?.persona || new URLSearchParams(location.search).get('persona') || 'attorney';
  
  const [formData, setFormData] = useState({
    // Credentials
    professionalType: '',
    licenseNumber: '',
    licenseState: '',
    licenseFile: null,
    barNumber: '',
    cpaNumber: '',
    cfpNumber: '',
    
    // Profile
    firstName: '',
    lastName: '',
    title: '',
    firm: '',
    bio: '',
    specializations: [],
    yearsExperience: '',
    profilePhoto: null,
    
    // Contact
    email: '',
    phone: '',
    website: '',
    linkedIn: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    
    // Settings
    acceptsLeads: true,
    leadRadius: 50,
    servicesOffered: [],
    consultationFee: '',
    languages: ['English'],
    availability: 'full_time',
    
    // Payment
    stripeConnectId: '',
    bankAccountLast4: '',
    taxId: '',
    preferredPayoutSchedule: 'weekly',
    
    // Training
    trainingProgress: 0,
    examScore: null,
    termsAccepted: false
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [uploadProgress, setUploadProgress] = useState({});

  const getStepContent = () => {
    switch (ONBOARDING_STEPS[currentStep].id) {
      case 'welcome':
        return <WelcomeStep persona={persona} />;
      case 'credentials':
        return <CredentialsStep formData={formData} onChange={updateFormData} errors={errors} persona={persona} />;
      case 'profile':
        return <ProfileStep formData={formData} onChange={updateFormData} errors={errors} />;
      case 'training':
        return <TrainingStep formData={formData} onChange={updateFormData} />;
      case 'payment':
        return <PaymentStep formData={formData} onChange={updateFormData} errors={errors} />;
      case 'launch':
        return <LaunchStep formData={formData} persona={persona} />;
      default:
        return null;
    }
  };

  const updateFormData = (updates) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  const validateStep = () => {
    const newErrors = {};
    const stepId = ONBOARDING_STEPS[currentStep].id;

    switch (stepId) {
      case 'credentials':
        if (!formData.professionalType) newErrors.professionalType = 'Required';
        if (!formData.licenseNumber) newErrors.licenseNumber = 'Required';
        if (!formData.licenseState) newErrors.licenseState = 'Required';
        break;
      case 'profile':
        if (!formData.firstName) newErrors.firstName = 'Required';
        if (!formData.lastName) newErrors.lastName = 'Required';
        if (!formData.title) newErrors.title = 'Required';
        if (!formData.bio || formData.bio.length < 100) newErrors.bio = 'Minimum 100 characters';
        break;
      case 'payment':
        if (!formData.taxId) newErrors.taxId = 'Required for tax reporting';
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = async () => {
    if (!validateStep()) return;

    if (currentStep === ONBOARDING_STEPS.length - 1) {
      await completeOnboarding();
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const completeOnboarding = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API.PROFESSIONAL}/onboarding/complete`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        throw new Error('Failed to complete onboarding');
      }

      // Route to advisor application for verification after onboarding
      navigate('/community/advisors/apply', { 
        state: { 
          fromOnboarding: true,
          professionalData: formData 
        } 
      });
    } catch (err) {
      console.error('Onboarding error:', err);
      setErrors({ submit: 'Failed to complete onboarding. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const progress = ((currentStep + 1) / ONBOARDING_STEPS.length) * 100;

  return (
    <div className="professional-onboarding">
      <div className="onboarding-container">
        {/* Theme Toggle & Progress Header */}
        <div className="onboarding-header">
          <div className="onboarding-header__top">
            <div className="onboarding-header__brand">
              <h1 className="onboarding-header__title">HEIR Professional</h1>
              <p className="onboarding-header__subtitle">Join our verified network</p>
            </div>
            <ThemeToggle size="medium" showLabel={false} variant="outlined" />
          </div>
          <div className="progress-indicator">
            <div className="progress-info">
              <span className="progress-text">
                Step {currentStep + 1} of {ONBOARDING_STEPS.length}: {ONBOARDING_STEPS[currentStep].title}
              </span>
              <span className="progress-percentage">
                {Math.round(((currentStep + 1) / ONBOARDING_STEPS.length) * 100)}% complete
              </span>
            </div>
            <div className="progress-bar">
              <motion.div 
                className="progress-fill"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
            <div className="step-dots">
              {ONBOARDING_STEPS.map((step, index) => (
                <div
                  key={step.id}
                  className={`step-dot ${index === currentStep ? 'active' : ''} ${index < currentStep ? 'completed' : ''}`}
                >
                  {index < currentStep ? <Check size={12} /> : index + 1}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Step Content */}
        <div className="onboarding-content">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="step-container"
            >
              <div className="step-header">
                <div className="step-icon">{ONBOARDING_STEPS[currentStep].icon}</div>
                <div className="step-info">
                  <h2>{ONBOARDING_STEPS[currentStep].title}</h2>
                  <p>{ONBOARDING_STEPS[currentStep].description}</p>
                </div>
              </div>

              <div className="step-body">
                {getStepContent()}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation Footer */}
        <div className="onboarding-footer">
          <button
            className="btn-secondary"
            onClick={handlePrevious}
            disabled={currentStep === 0}
          >
            <ChevronLeft size={18} />
            Previous
          </button>
          
          <button
            className="btn-primary"
            onClick={handleNext}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="spinner" size={18} />
            ) : currentStep === ONBOARDING_STEPS.length - 1 ? (
              <>Launch Dashboard <Rocket size={18} /></>
            ) : (
              <>Next <ChevronRight size={18} /></>
            )}
          </button>
        </div>

        {errors.submit && (
          <div className="error-message" role="alert" aria-live="polite">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{errors.submit}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// Step Components
function WelcomeStep({ persona }) {
  const personaConfig = {
    attorney: {
      title: 'Welcome Estate Planning Attorneys',
      subtitle: 'Integrate smart contracts into your practice',
      benefits: [
        { icon: DollarSign, title: 'Earn Commissions', desc: 'Generate additional revenue streams beyond hourly billing' },
        { icon: Shield, title: 'Smart Estate Tools', desc: 'Blockchain-powered wills and trusts for your clients' },
        { icon: MessageSquare, title: 'AI Legal Assistant', desc: 'Draft estate documents with AI-powered precision' },
        { icon: Users, title: 'Expand Practice', desc: 'Serve tech-savvy clients with digital asset needs' }
      ]
    },
    advisor: {
      title: 'Welcome Wealth Advisors',
      subtitle: 'Offer comprehensive digital asset solutions',
      benefits: [
        { icon: DollarSign, title: 'Revenue Sharing', desc: '25-35% commission on all client services' },
        { icon: TrendingUp, title: 'Portfolio Growth', desc: 'Add digital estate planning to your offerings' },
        { icon: Shield, title: 'Client Protection', desc: 'Secure digital wealth transfers for HNW clients' },
        { icon: Award, title: 'Certification', desc: 'Become a certified digital estate specialist' }
      ]
    },
    family_office: {
      title: 'Welcome Family Offices',
      subtitle: 'Manage multi-generational digital wealth',
      benefits: [
        { icon: Users, title: 'Multi-Family Support', desc: 'Manage estates across multiple family branches' },
        { icon: Globe, title: 'Global Compliance', desc: 'Navigate international inheritance laws' },
        { icon: Shield, title: 'Asset Security', desc: 'Military-grade protection for digital assets' },
        { icon: DollarSign, title: 'Volume Discounts', desc: 'Special rates for family office clients' }
      ]
    },
    tax: {
      title: 'Welcome Tax Professionals',
      subtitle: 'Navigate crypto estate tax complexities',
      benefits: [
        { icon: FileText, title: 'Tax Optimization', desc: 'Structure estates for maximum tax efficiency' },
        { icon: Calculator, title: 'Basis Tracking', desc: 'Automated cost basis for inherited assets' },
        { icon: Shield, title: 'Compliance Tools', desc: 'Stay current with evolving crypto regulations' },
        { icon: DollarSign, title: 'New Revenue', desc: 'Expand services to crypto-wealthy clients' }
      ]
    }
  };

  const config = personaConfig[persona] || personaConfig.attorney;

  return (
    <div className="welcome-step">
      <div className="welcome-header">
        <h2>{config.title}</h2>
        <p>{config.subtitle}</p>
      </div>

      <div className="welcome-video">
        <div className="video-placeholder">
          <Play size={48} />
          <p>Watch Overview Video</p>
        </div>
      </div>

      <div className="benefits-grid">
        {config.benefits.map((benefit, idx) => {
          const Icon = benefit.icon;
          return (
            <div key={idx} className="benefit-card">
              <Icon className="benefit-icon" />
              <h3>{benefit.title}</h3>
              <p>{benefit.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="value-proposition">
        <h3>Why Join HEIR Professional?</h3>
        <ul>
          <li>Average professional earns $4,500/month in commissions</li>
          <li>Reduce document drafting time by 70%</li>
          <li>Serve digital-native clients with blockchain estate planning</li>
          <li>Join a network of 500+ verified professionals</li>
        </ul>
      </div>
    </div>
  );
}

function CredentialsStep({ formData, onChange, errors }) {
  const professionalTypes = [
    { value: 'attorney', label: 'Attorney / Lawyer', icon: '⚖️' },
    { value: 'cpa', label: 'CPA / Accountant', icon: '📊' },
    { value: 'cfp', label: 'CFP / Financial Planner', icon: '📈' },
    { value: 'trust_officer', label: 'Trust Officer', icon: '🏛️' },
    { value: 'wealth_manager', label: 'Wealth Manager', icon: '💰' }
  ];

  return (
    <div className="credentials-step">
      <div className="form-group">
        <label>Professional Type *</label>
        <div className="professional-type-grid">
          {professionalTypes.map(type => (
            <button
              key={type.value}
              className={`type-card ${formData.professionalType === type.value ? 'selected' : ''}`}
              onClick={() => onChange({ professionalType: type.value })}
            >
              <span className="type-icon">{type.icon}</span>
              <span className="type-label">{type.label}</span>
            </button>
          ))}
        </div>
        {errors.professionalType && <span className="error">{errors.professionalType}</span>}
      </div>

      {formData.professionalType === 'attorney' && (
        <div className="form-group">
          <label>Bar Number *</label>
          <input
            type="text"
            value={formData.barNumber}
            onChange={(e) => onChange({ barNumber: e.target.value })}
            placeholder="Enter your bar number"
          />
        </div>
      )}

      {formData.professionalType === 'cpa' && (
        <div className="form-group">
          <label>CPA License Number *</label>
          <input
            type="text"
            value={formData.cpaNumber}
            onChange={(e) => onChange({ cpaNumber: e.target.value })}
            placeholder="Enter your CPA license number"
          />
        </div>
      )}

      {formData.professionalType === 'cfp' && (
        <div className="form-group">
          <label>CFP Certificate Number *</label>
          <input
            type="text"
            value={formData.cfpNumber}
            onChange={(e) => onChange({ cfpNumber: e.target.value })}
            placeholder="Enter your CFP certificate number"
          />
        </div>
      )}

      <div className="form-row">
        <div className="form-group">
          <label>License Number *</label>
          <input
            type="text"
            value={formData.licenseNumber}
            onChange={(e) => onChange({ licenseNumber: e.target.value })}
            placeholder="Primary license number"
          />
          {errors.licenseNumber && <span className="error">{errors.licenseNumber}</span>}
        </div>

        <div className="form-group">
          <label>License State *</label>
          <select
            value={formData.licenseState}
            onChange={(e) => onChange({ licenseState: e.target.value })}
          >
            <option value="">Select state</option>
            <option value="CA">California</option>
            <option value="NY">New York</option>
            <option value="TX">Texas</option>
            <option value="FL">Florida</option>
            {/* Add all states */}
          </select>
          {errors.licenseState && <span className="error">{errors.licenseState}</span>}
        </div>
      </div>

      <div className="form-group">
        <label>Upload License Document</label>
        <div className="file-upload">
          <Upload size={24} />
          <span>Click to upload or drag and drop</span>
          <input
            type="file"
            accept=".pdf,.jpg,.png"
            onChange={(e) => onChange({ licenseFile: e.target.files[0] })}
          />
        </div>
        <p className="helper-text">Upload a copy of your professional license (PDF, JPG, or PNG)</p>
      </div>

      <div className="verification-notice">
        <AlertCircle size={16} />
        <p>Your credentials will be verified within 24-48 hours. You can continue with onboarding while verification is pending.</p>
      </div>
    </div>
  );
}

function ProfileStep({ formData, onChange, errors }) {
  const specializations = [
    'Estate Planning',
    'Trust Administration',
    'Probate',
    'Tax Planning',
    'Asset Protection',
    'Business Succession',
    'Charitable Planning',
    'International Estate Planning',
    'Digital Assets',
    'Real Estate',
    'Elder Law',
    'Special Needs Planning'
  ];

  return (
    <div className="profile-step">
      <div className="form-section">
        <h3>Personal Information</h3>
        <div className="form-row">
          <div className="form-group">
            <label>First Name *</label>
            <input
              type="text"
              value={formData.firstName}
              onChange={(e) => onChange({ firstName: e.target.value })}
              placeholder="John"
            />
            {errors.firstName && <span className="error">{errors.firstName}</span>}
          </div>

          <div className="form-group">
            <label>Last Name *</label>
            <input
              type="text"
              value={formData.lastName}
              onChange={(e) => onChange({ lastName: e.target.value })}
              placeholder="Smith"
            />
            {errors.lastName && <span className="error">{errors.lastName}</span>}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Professional Title *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder="Senior Estate Planning Attorney"
            />
            {errors.title && <span className="error">{errors.title}</span>}
          </div>

          <div className="form-group">
            <label>Firm/Company</label>
            <input
              type="text"
              value={formData.firm}
              onChange={(e) => onChange({ firm: e.target.value })}
              placeholder="Smith & Associates Law Firm"
            />
          </div>
        </div>

        <div className="form-group">
          <label>Years of Experience</label>
          <select
            value={formData.yearsExperience}
            onChange={(e) => onChange({ yearsExperience: e.target.value })}
          >
            <option value="">Select range</option>
            <option value="0-2">0-2 years</option>
            <option value="3-5">3-5 years</option>
            <option value="6-10">6-10 years</option>
            <option value="11-20">11-20 years</option>
            <option value="20+">20+ years</option>
          </select>
        </div>
      </div>

      <div className="form-section">
        <h3>Professional Profile</h3>
        <div className="form-group">
          <label>Profile Photo</label>
          <div className="photo-upload">
            <div className="photo-preview">
              {formData.profilePhoto ? (
                <img src={URL.createObjectURL(formData.profilePhoto)} alt="Profile" />
              ) : (
                <Camera size={32} />
              )}
            </div>
            <div className="photo-instructions">
              <p>Upload a professional headshot</p>
              <p className="helper-text">JPG or PNG, max 5MB</p>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => onChange({ profilePhoto: e.target.files[0] })}
              />
            </div>
          </div>
        </div>

        <div className="form-group">
          <label>Professional Bio * (min 100 characters)</label>
          <textarea
            value={formData.bio}
            onChange={(e) => onChange({ bio: e.target.value })}
            placeholder="Tell potential clients about your experience, approach, and what makes you unique..."
            rows={5}
          />
          <div className="character-count">
            {formData.bio.length}/100 minimum characters
          </div>
          {errors.bio && <span className="error">{errors.bio}</span>}
        </div>

        <div className="form-group">
          <label>Areas of Specialization</label>
          <div className="specialization-grid">
            {specializations.map(spec => (
              <label key={spec} className="checkbox-label">
                <input
                  type="checkbox"
                  checked={formData.specializations.includes(spec)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      onChange({ specializations: [...formData.specializations, spec] });
                    } else {
                      onChange({ 
                        specializations: formData.specializations.filter(s => s !== spec) 
                      });
                    }
                  }}
                />
                <span>{spec}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="form-section">
        <h3>Contact Information</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => onChange({ email: e.target.value })}
              placeholder="john@example.com"
            />
          </div>

          <div className="form-group">
            <label>Phone</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => onChange({ phone: e.target.value })}
              placeholder="(555) 123-4567"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Website</label>
            <input
              type="url"
              value={formData.website}
              onChange={(e) => onChange({ website: e.target.value })}
              placeholder="https://example.com"
            />
          </div>

          <div className="form-group">
            <label>LinkedIn Profile</label>
            <input
              type="url"
              value={formData.linkedIn}
              onChange={(e) => onChange({ linkedIn: e.target.value })}
              placeholder="https://linkedin.com/in/username"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function TrainingStep({ formData, onChange }) {
  const modules = [
    { id: 1, title: 'Platform Overview', duration: '15 min', completed: true },
    { id: 2, title: 'VIP Copilot Mastery', duration: '30 min', completed: true },
    { id: 3, title: 'Contract Builder', duration: '45 min', completed: false },
    { id: 4, title: 'Client Management', duration: '20 min', completed: false },
    { id: 5, title: 'Compliance & Ethics', duration: '25 min', completed: false },
    { id: 6, title: 'Earning Commissions', duration: '15 min', completed: false }
  ];

  return (
    <div className="training-step">
      <div className="training-overview">
        <div className="training-progress">
          <div className="progress-stats">
            <div className="stat">
              <span className="stat-value">2/6</span>
              <span className="stat-label">Modules Completed</span>
            </div>
            <div className="stat">
              <span className="stat-value">33%</span>
              <span className="stat-label">Progress</span>
            </div>
            <div className="stat">
              <span className="stat-value">2.5 hrs</span>
              <span className="stat-label">Time Remaining</span>
            </div>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: '33%' }} />
          </div>
        </div>
      </div>

      <div className="training-modules">
        <h3>Required Training Modules</h3>
        <div className="modules-list">
          {modules.map(module => (
            <div key={module.id} className={`module-card ${module.completed ? 'completed' : ''}`}>
              <div className="module-status">
                {module.completed ? (
                  <CheckCircle2 size={20} className="check-icon" />
                ) : (
                  <div className="status-circle" />
                )}
              </div>
              <div className="module-info">
                <h4>{module.title}</h4>
                <p>{module.duration}</p>
              </div>
              <button 
                className="module-action"
                onClick={() => window.open('/professional/training', '_blank')}
              >
                {module.completed ? 'Review' : 'Start'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="training-note">
        <AlertCircle size={16} />
        <p>You can complete training after onboarding, but certification requires all modules to be completed and passing the exam with 80% or higher.</p>
      </div>

      <div className="training-cta">
        <button 
          className="btn-training"
          onClick={() => window.open('/professional/training', '_blank')}
        >
          <BookOpen size={18} />
          Open Training Center
        </button>
      </div>
    </div>
  );
}

function PaymentStep({ formData, onChange, errors }) {
  return (
    <div className="payment-step">
      <div className="earnings-preview">
        <h3>Earnings Potential</h3>
        <div className="earnings-calculator">
          <div className="calc-input">
            <label>Clients per month</label>
            <input type="number" defaultValue="10" />
          </div>
          <div className="calc-input">
            <label>Avg service value</label>
            <input type="number" defaultValue="500" />
          </div>
          <div className="calc-result">
            <span className="label">Estimated monthly earnings</span>
            <span className="value">$1,250</span>
          </div>
        </div>
      </div>

      <div className="payment-setup">
        <h3>Payment Information</h3>
        
        <div className="stripe-connect">
          <div className="stripe-banner">
            <CreditCard size={24} />
            <div>
              <h4>Connect with Stripe</h4>
              <p>Secure payment processing and automated payouts</p>
            </div>
            <button className="btn-connect">
              Connect Stripe Account
            </button>
          </div>
        </div>

        <div className="form-group">
          <label>Tax ID (EIN or SSN) *</label>
          <input
            type="text"
            value={formData.taxId}
            onChange={(e) => onChange({ taxId: e.target.value })}
            placeholder="XX-XXXXXXX"
          />
          {errors.taxId && <span className="error">{errors.taxId}</span>}
          <p className="helper-text">Required for 1099 tax reporting</p>
        </div>

        <div className="form-group">
          <label>Preferred Payout Schedule</label>
          <select
            value={formData.preferredPayoutSchedule}
            onChange={(e) => onChange({ preferredPayoutSchedule: e.target.value })}
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="biweekly">Bi-weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>

        <div className="commission-structure">
          <h4>Commission Structure</h4>
          <div className="commission-tiers">
            <div className="tier">
              <span className="tier-label">Base Rate</span>
              <span className="tier-value">25%</span>
            </div>
            <div className="tier">
              <span className="tier-label">Silver (10+ clients)</span>
              <span className="tier-value">30%</span>
            </div>
            <div className="tier">
              <span className="tier-label">Gold (25+ clients)</span>
              <span className="tier-value">35%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LaunchStep({ formData }) {
  return (
    <div className="launch-step">
      <div className="launch-hero">
        <Trophy size={64} className="trophy-icon" />
        <h2>You're All Set!</h2>
        <p>Welcome to the HEIR Professional Network</p>
      </div>

      <div className="launch-checklist">
        <h3>Setup Complete</h3>
        <div className="checklist-items">
          <div className="checklist-item">
            <Check size={16} />
            <span>Professional credentials submitted</span>
          </div>
          <div className="checklist-item">
            <Check size={16} />
            <span>Profile created</span>
          </div>
          <div className="checklist-item">
            <Check size={16} />
            <span>Payment method configured</span>
          </div>
          <div className="checklist-item">
            <Check size={16} />
            <span>Training started</span>
          </div>
        </div>
      </div>

      <div className="next-steps">
        <h3>Next Steps</h3>
        <div className="steps-grid">
          <div className="step-card">
            <div className="step-number">1</div>
            <h4>Complete Training</h4>
            <p>Finish all modules and pass the certification exam</p>
          </div>
          <div className="step-card">
            <div className="step-number">2</div>
            <h4>Optimize Profile</h4>
            <p>Add more details to attract high-quality clients</p>
          </div>
          <div className="step-card">
            <div className="step-number">3</div>
            <h4>Accept First Lead</h4>
            <p>Start with practice mode to get comfortable</p>
          </div>
          <div className="step-card">
            <div className="step-number">4</div>
            <h4>Earn Commissions</h4>
            <p>Help clients and earn 25-35% on all services</p>
          </div>
        </div>
      </div>

      <div className="welcome-bonus">
        <div className="bonus-banner">
          <DollarSign size={24} />
          <div>
            <h4>Welcome Bonus Available!</h4>
            <p>Complete your first 3 clients this month to earn a $500 bonus</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper Components
function CheckCircle2({ size, className }) {
  return (
    <div className={`check-circle ${className}`}>
      <Check size={size || 16} />
    </div>
  );
}