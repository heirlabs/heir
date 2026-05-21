import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { 
  ArrowLeft, ArrowRight, Check, FileText, Save, 
  Eye, EyeOff, Send, AlertCircle, Loader, Lock, Shield 
} from 'lucide-react';
import DocumentTypeSelector from '../components/legal/DocumentTypeSelector';
import WillTemplate from '../components/legal/WillTemplate';
import TrustTemplate from '../components/legal/TrustTemplate';
import POATemplate from '../components/legal/POATemplate';
import HealthcareDirectiveTemplate from '../components/legal/HealthcareDirectiveTemplate';
import HIPAATemplate from '../components/legal/HIPAATemplate';
import DigitalAssetListTemplate from '../components/legal/DigitalAssetListTemplate';
import BeneficiaryDesignationsTemplate from '../components/legal/BeneficiaryDesignationsTemplate';
import PODTODTemplate from '../components/legal/PODTODTemplate';
import LetterOfIntentTemplate from '../components/legal/LetterOfIntentTemplate';
import EthicalWillTemplate from '../components/legal/EthicalWillTemplate';
import GiftsMemoriesTemplate from '../components/legal/GiftsMemoriesTemplate';
import DocumentUpload from '../components/legal/DocumentUpload';
import { LegalDocumentsService } from '../services/legalDocuments';
import { VaultService } from '../services/vault';

const STEPS = [
  { id: 'type', label: 'Document Type' },
  { id: 'details', label: 'Enter Details' },
  { id: 'review', label: 'Review' },
  { id: 'sign', label: 'Sign' }
];

function DocumentBuilder() {
  const navigate = useNavigate();
  const { documentId } = useParams();
  const location = useLocation();
  
  const [currentStep, setCurrentStep] = useState(0);
  const [documentType, setDocumentType] = useState(null);
  const [formData, setFormData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [jurisdictionRules, setJurisdictionRules] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [savedDocumentId, setSavedDocumentId] = useState(documentId || null);
  const [previewUrl, setPreviewUrl] = useState(null);
  
  // Encryption state
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinAction, setPinAction] = useState(null); // 'save' | 'load'
  const [isEncrypted, setIsEncrypted] = useState(false);
  const [sessionPin, setSessionPin] = useState(null); // PIN kept in memory during session

  // Load existing document if editing
  useEffect(() => {
    if (documentId) {
      // Try to load without PIN first to check if encrypted
      LegalDocumentsService.getDocument(documentId).then(doc => {
        if (doc.isEncrypted && !sessionPin) {
          // Document is encrypted, need PIN to decrypt
          setPinAction('load');
          setShowPinModal(true);
          setSavedDocumentId(documentId);
          setDocumentType(doc.type);
          setIsEncrypted(true);
        } else {
          setDocumentType(doc.type);
          setFormData(doc.data);
          setSavedDocumentId(documentId);
          setIsEncrypted(doc.isEncrypted || false);
          setCurrentStep(1);
        }
      }).catch(err => {
        console.error('Failed to load document:', err);
        setError(err.message || 'Failed to load document');
      });
    }
  }, [documentId]);

  // Load user profile for auto-population
  useEffect(() => {
    loadProfile();
  }, []);

  // Check if coming from contract with pre-populate data
  useEffect(() => {
    if (location.state?.fromContract && location.state?.contractData) {
      autoPopulateFromContract(location.state.contractData);
    }
  }, [location.state]);

  const loadProfile = () => {
    const user = VaultService.user;
    if (user) {
      setProfile(user.profile);
    }
  };

  const loadDocument = async (id, decryptionPin) => {
    setIsLoading(true);
    try {
      const doc = await LegalDocumentsService.getDocument(id, decryptionPin);
      setDocumentType(doc.type);
      setFormData(doc.data);
      setSavedDocumentId(id);
      setIsEncrypted(doc.isEncrypted || false);
      if (doc.isEncrypted && decryptionPin) {
        setSessionPin(decryptionPin);
      }
      // Skip to details step if editing
      setCurrentStep(1);
    } catch (err) {
      console.error('Failed to load document:', err);
      setError(err.message || 'Failed to load document');
    } finally {
      setIsLoading(false);
    }
  };

  const autoPopulateFromContract = async (contractData) => {
    try {
      const preFilledData = await LegalDocumentsService.autoPopulateFromContract(
        contractData.address,
        documentType || 'will'
      );
      setFormData(prev => ({ ...prev, ...preFilledData }));
    } catch (err) {
      console.error('Failed to auto-populate:', err);
    }
  };

  const handleTypeSelect = (type) => {
    setDocumentType(type);
    setError(null);
  };

  const handleFormDataChange = (data) => {
    setFormData(data);
  };

  const validateStep = () => {
    switch (currentStep) {
      case 0: // Type selection
        if (!documentType) {
          setError('Please select a document type');
          return false;
        }
        break;
      case 1: // Details
        if (!formData) {
          setError('Please fill in the required fields');
          return false;
        }
        // Basic validation
        if (documentType === 'will') {
          if (!formData.testator?.firstName || !formData.testator?.lastName) {
            setError('Please enter your name');
            return false;
          }
          if (!formData.executor?.firstName || !formData.executor?.lastName) {
            setError('Please designate an executor');
            return false;
          }
          if (formData.beneficiaries?.length === 0) {
            setError('Please add at least one beneficiary');
            return false;
          }
          const totalPercent = formData.beneficiaries?.reduce(
            (sum, b) => sum + (parseFloat(b.percentage) || 0), 0
          );
          if (totalPercent !== 100) {
            setError(`Beneficiary percentages must equal 100% (currently ${totalPercent}%)`);
            return false;
          }
        }
        break;
      default:
        break;
    }
    setError(null);
    return true;
  };

  const handleNext = async () => {
    if (!validateStep()) return;

    // Save draft before moving to review
    if (currentStep === 1) {
      await saveDraft(sessionPin);
      // If the PIN modal opened, don't advance step yet
      if (showPinModal) return;
    }

    // Generate preview when moving to review
    if (currentStep === 1 && savedDocumentId) {
      try {
        const preview = await LegalDocumentsService.getDocumentPreview(savedDocumentId);
        if (preview.isEncrypted) {
          // For encrypted docs, the preview contains encrypted PDF data
          // We'd need to decrypt it client-side; for now show a message
          setPreviewUrl(null);
        } else {
          setPreviewUrl(preview.previewUrl);
        }
      } catch (err) {
        console.error('Failed to generate preview:', err);
      }
    }

    setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1));
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
    setError(null);
  };

  const saveDraft = async (encryptionPin) => {
    const pinToUse = encryptionPin || sessionPin;
    
    // If user has a PIN, always encrypt; if no PIN, prompt for one on first save
    if (!pinToUse && VaultService.user?.stableId) {
      setPinAction('save');
      setShowPinModal(true);
      return;
    }

    setIsSaving(true);
    try {
      if (savedDocumentId) {
        // Update existing
        await LegalDocumentsService.updateDocument(savedDocumentId, formData, pinToUse);
      } else {
        // Create new
        const result = await LegalDocumentsService.generateDocument(
          documentType,
          formData,
          formData?.testator?.country || 'us',
          pinToUse
        );
        setSavedDocumentId(result.documentId);
        setIsEncrypted(result.isEncrypted || !!pinToUse);
      }
      if (pinToUse) {
        setSessionPin(pinToUse);
        setIsEncrypted(true);
      }
    } catch (err) {
      console.error('Failed to save draft:', err);
      throw err;
    } finally {
      setIsSaving(false);
    }
  };

  const handlePinChange = useCallback((e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 4);
    setPin(value);
  }, []);

  const handlePinSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (pin.length !== 4) {
      setError('PIN must be 4 digits');
      return;
    }

    setShowPinModal(false);
    setError(null);

    if (pinAction === 'save') {
      try {
        await saveDraft(pin);
        setPin('');
      } catch (err) {
        setError(err.message || 'Failed to save with encryption');
      }
    } else if (pinAction === 'load') {
      await loadDocument(savedDocumentId || documentId, pin);
      setPin('');
    }
    setPinAction(null);
  }, [pin, pinAction, savedDocumentId, documentId]);

  const handlePinCancel = useCallback(() => {
    setShowPinModal(false);
    setPin('');
    setPinAction(null);
  }, []);

  const handleSaveDraft = async () => {
    try {
      await saveDraft();
      if (!showPinModal) {
        // Only show success if we didn't open the PIN modal
        alert('Draft saved successfully!');
      }
    } catch (err) {
      setError(err.message || 'Failed to save draft');
    }
  };

  const handleSendForSignature = () => {
    if (savedDocumentId) {
      navigate(`/legal-documents/sign/${savedDocumentId}`);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <DocumentTypeSelector
            selectedType={documentType}
            onSelect={handleTypeSelect}
          />
        );
      
      case 1:
        return renderFormByType();
      
      case 2:
        return renderReview();
      
      case 3:
        return renderSignatureStep();
      
      default:
        return null;
    }
  };

  const UPLOAD_ONLY_TYPES = [
    'identity-verification', 'family-status', 'property-documents', 'insurance-documents'
  ];

  const handleUploadComplete = (result) => {
    setSavedDocumentId(result.documentId);
    setIsEncrypted(result.isEncrypted || false);
    navigate('/legal-documents');
  };

  const handleUploadCancel = () => {
    navigate('/legal-documents');
  };

  const renderFormByType = () => {
    // Upload-only document types
    if (UPLOAD_ONLY_TYPES.includes(documentType)) {
      const typeNames = {
        'identity-verification': 'Identity Document',
        'family-status': 'Family Document',
        'property-documents': 'Property Document',
        'insurance-documents': 'Insurance Document'
      };
      return (
        <DocumentUpload
          documentType={documentType}
          documentName={typeNames[documentType] || documentType}
          onUploadComplete={handleUploadComplete}
          onCancel={handleUploadCancel}
        />
      );
    }

    // Generatable document types
    switch (documentType) {
      case 'will':
        return (
          <WillTemplate
            initialData={formData}
            profile={profile}
            jurisdictionRules={jurisdictionRules}
            onDataChange={handleFormDataChange}
          />
        );
      
      case 'trust':
        return (
          <TrustTemplate
            initialData={formData}
            profile={profile}
            jurisdictionRules={jurisdictionRules}
            onDataChange={handleFormDataChange}
          />
        );
      
      case 'poa':
        return (
          <POATemplate
            initialData={formData}
            profile={profile}
            jurisdictionRules={jurisdictionRules}
            onDataChange={handleFormDataChange}
          />
        );
      
      case 'healthcare_directive':
        return (
          <HealthcareDirectiveTemplate
            initialData={formData}
            profile={profile}
            jurisdictionRules={jurisdictionRules}
            onDataChange={handleFormDataChange}
          />
        );

      case 'hipaa':
        return (
          <HIPAATemplate
            initialData={formData}
            profile={profile}
            onDataChange={handleFormDataChange}
          />
        );

      case 'digital-asset-list':
        return (
          <DigitalAssetListTemplate
            initialData={formData}
            profile={profile}
            onDataChange={handleFormDataChange}
          />
        );

      case 'beneficiary-designations':
        return (
          <BeneficiaryDesignationsTemplate
            initialData={formData}
            profile={profile}
            onDataChange={handleFormDataChange}
          />
        );

      case 'pod-tod':
        return (
          <PODTODTemplate
            initialData={formData}
            profile={profile}
            onDataChange={handleFormDataChange}
          />
        );

      case 'letter-of-intent':
        return (
          <LetterOfIntentTemplate
            initialData={formData}
            profile={profile}
            onDataChange={handleFormDataChange}
          />
        );

      case 'ethical-will':
        return (
          <EthicalWillTemplate
            initialData={formData}
            profile={profile}
            onDataChange={handleFormDataChange}
          />
        );

      case 'gifts-memories':
        return (
          <GiftsMemoriesTemplate
            initialData={formData}
            profile={profile}
            onDataChange={handleFormDataChange}
          />
        );
      
      default:
        return null;
    }
  };

  const renderReview = () => {
    return (
      <div>
        <div style={{
          background: 'var(--color-surface)',
          borderRadius: '12px',
          padding: '1.5rem',
          marginBottom: '1.5rem'
        }}>
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Eye size={20} color="#cfb53b" /> Document Preview
          </h3>
          
          {previewUrl ? (
            <iframe
              src={previewUrl}
              style={{
                width: '100%',
                height: '600px',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                background: 'white'
              }}
              title="Document Preview"
            />
          ) : (
            <div style={{
              height: '400px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--color-surface)',
              borderRadius: '8px',
              border: '1px dashed var(--color-border)'
            }}>
              <div style={{ textAlign: 'center' }}>
                <Loader size={32} color="var(--color-text-subtle)" style={{ animation: 'spin 1s linear infinite' }} />
                <p style={{ marginTop: '1rem', opacity: 0.5 }}>Generating preview...</p>
              </div>
            </div>
          )}
        </div>

        {/* Summary */}
        {formData && documentType === 'will' && (
          <div style={{
            background: 'var(--color-surface)',
            borderRadius: '12px',
            padding: '1.5rem'
          }}>
            <h3 style={{ marginBottom: '1rem' }}>Document Summary</h3>
            
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.85rem', opacity: 0.6 }}>Testator</label>
                <p style={{ margin: '0.25rem 0 0 0' }}>
                  {formData.testator?.firstName} {formData.testator?.lastName}
                </p>
              </div>
              
              <div>
                <label style={{ fontSize: '0.85rem', opacity: 0.6 }}>Executor</label>
                <p style={{ margin: '0.25rem 0 0 0' }}>
                  {formData.executor?.firstName} {formData.executor?.lastName}
                </p>
              </div>
              
              <div>
                <label style={{ fontSize: '0.85rem', opacity: 0.6 }}>Beneficiaries</label>
                <ul style={{ margin: '0.25rem 0 0 0', paddingLeft: '1.25rem' }}>
                  {formData.beneficiaries?.map((b, i) => (
                    <li key={i}>
                      {b.firstName} {b.lastName} ({b.percentage}%)
                    </li>
                  ))}
                </ul>
              </div>
              
              {formData.hasMinorChildren && formData.guardians?.primary?.firstName && (
                <div>
                  <label style={{ fontSize: '0.85rem', opacity: 0.6 }}>Guardian</label>
                  <p style={{ margin: '0.25rem 0 0 0' }}>
                    {formData.guardians.primary.firstName} {formData.guardians.primary.lastName}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderSignatureStep = () => {
    return (
      <div style={{
        background: 'var(--color-surface)',
        borderRadius: '12px',
        padding: '2rem',
        textAlign: 'center'
      }}>
        <div style={{
          background: 'rgba(207, 181, 59, 0.1)',
          width: 'fit-content',
          padding: '1.5rem',
          borderRadius: '50%',
          margin: '0 auto 1.5rem'
        }}>
          <Send size={40} color="#cfb53b" />
        </div>
        
        <h2 style={{ marginBottom: '0.75rem' }}>Ready to Sign</h2>
        <p style={{ opacity: 0.7, marginBottom: '2rem', maxWidth: '500px', margin: '0 auto 2rem' }}>
          Your document has been created and is ready for signature. 
          Click below to send it for e-signature via OpenSign.
        </p>
        
        <button
          onClick={handleSendForSignature}
          style={{
            background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
            color: 'black',
            border: 'none',
            padding: '1rem 2rem',
            borderRadius: '25px',
            fontWeight: 'bold',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '1rem'
          }}
        >
          <Send size={18} /> Send for Signature
        </button>
        
        <p style={{ marginTop: '1.5rem', fontSize: '0.85rem', opacity: 0.5 }}>
          You and any required witnesses will receive an email to sign electronically.
        </p>
      </div>
    );
  };

  const renderPinModal = () => {
    if (!showPinModal) return null;

    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.85)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999
      }}>
        <div style={{
          background: 'var(--color-surface)',
          borderRadius: '20px',
          padding: '2.5rem',
          maxWidth: '420px',
          width: '90%',
          border: '1px solid rgba(207, 181, 59, 0.3)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <div style={{
              background: 'rgba(207, 181, 59, 0.15)',
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem'
            }}>
              <Shield size={32} color="#cfb53b" />
            </div>
            <h3 style={{ color: 'var(--color-text)', marginBottom: '0.5rem' }}>
              {pinAction === 'load' ? 'Decrypt Document' : 'Encrypt & Save'}
            </h3>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
              {pinAction === 'load' 
                ? 'Enter your vault PIN to decrypt this document.' 
                : 'Enter your vault PIN to encrypt this document. Only you can decrypt it.'}
            </p>
          </div>

          <form onSubmit={handlePinSubmit}>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{
                display: 'block',
                fontSize: '0.85rem',
                fontWeight: '500',
                color: 'var(--color-text-muted)',
                marginBottom: '0.5rem',
                textAlign: 'center'
              }}>
                Vault PIN
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPin ? 'text' : 'password'}
                  value={pin}
                  onChange={handlePinChange}
                  style={{
                    width: '100%',
                    background: 'var(--color-surface)',
                    border: '2px solid rgba(207, 181, 59, 0.3)',
                    borderRadius: '16px',
                    padding: '1.25rem 3.5rem 1.25rem 1.5rem',
                    color: 'var(--color-text)',
                    textAlign: 'center',
                    fontSize: '1.8rem',
                    letterSpacing: '0.5rem',
                    outline: 'none',
                    fontFamily: 'monospace',
                    boxSizing: 'border-box'
                  }}
                  placeholder="● ● ● ●"
                  maxLength={4}
                  autoComplete="off"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  style={{
                    position: 'absolute',
                    right: '1rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--color-text-subtle)',
                    cursor: 'pointer',
                    padding: '0.5rem'
                  }}
                >
                  {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={handlePinCancel}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: '1px solid var(--color-border)',
                  borderRadius: '12px',
                  padding: '0.75rem',
                  color: 'var(--color-text-muted)',
                  cursor: 'pointer',
                  fontSize: '0.95rem'
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={pin.length !== 4}
                style={{
                  flex: 1,
                  background: pin.length === 4 
                    ? 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)'
                    : 'var(--color-surface)',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '0.75rem',
                  color: pin.length === 4 ? 'black' : 'var(--color-text-subtle)',
                  cursor: pin.length === 4 ? 'pointer' : 'not-allowed',
                  fontWeight: 'bold',
                  fontSize: '0.95rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
              >
                <Lock size={16} />
                {pinAction === 'load' ? 'Decrypt' : 'Encrypt & Save'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--color-bg)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ textAlign: 'center' }}>
          <Loader size={48} color="#cfb53b" style={{ animation: 'spin 1s linear infinite' }} />
          <p style={{ color: 'var(--color-text)', marginTop: '1rem' }}>Loading document...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      padding: '2rem',
      fontFamily: 'Inter, sans-serif'
    }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        {/* Header */}
        <header style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          marginBottom: '2rem' 
        }}>
          <Link 
            to="/legal-documents" 
            style={{ 
              color: 'var(--color-text-muted)', 
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <ArrowLeft size={20} /> Back to Documents
          </Link>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {isEncrypted && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.35rem 0.75rem',
                background: 'rgba(76, 175, 80, 0.15)',
                border: '1px solid rgba(76, 175, 80, 0.3)',
                borderRadius: '20px',
                fontSize: '0.8rem',
                color: '#4caf50'
              }}>
                <Shield size={14} /> Encrypted
              </div>
            )}
            {currentStep > 0 && (
              <button
                onClick={handleSaveDraft}
                disabled={isSaving}
                style={{
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '20px',
                  padding: '0.5rem 1rem',
                  color: 'var(--color-text)',
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.9rem'
                }}
              >
                <Save size={16} /> {isSaving ? 'Saving...' : 'Save Draft'}
              </button>
            )}
          </div>
        </header>

        {/* Progress Steps */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center',
          marginBottom: '3rem'
        }}>
          {STEPS.map((step, index) => (
            <React.Fragment key={step.id}>
              <div style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center',
                opacity: index <= currentStep ? 1 : 0.4
              }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  background: index < currentStep 
                    ? '#4caf50' 
                    : index === currentStep 
                      ? '#cfb53b' 
                      : 'var(--color-surface)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 'bold',
                  color: index <= currentStep ? 'black' : 'var(--color-text)'
                }}>
                  {index < currentStep ? <Check size={18} /> : index + 1}
                </div>
                <span style={{ 
                  marginTop: '0.5rem', 
                  fontSize: '0.8rem',
                  whiteSpace: 'nowrap'
                }}>
                  {step.label}
                </span>
              </div>
              
              {index < STEPS.length - 1 && (
                <div style={{
                  flex: 1,
                  maxWidth: '100px',
                  height: '2px',
                  background: index < currentStep 
                    ? '#4caf50' 
                    : 'var(--color-border)',
                  margin: '18px 0.5rem 0'
                }} />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Error Message */}
        {error && (
          <div style={{
            background: 'rgba(255, 107, 107, 0.1)',
            border: '1px solid rgba(255, 107, 107, 0.3)',
            borderRadius: '8px',
            padding: '1rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <AlertCircle size={20} color="#ff6b6b" />
            <span style={{ color: '#ff6b6b' }}>{error}</span>
          </div>
        )}

        {/* Step Content */}
        <div style={{ marginBottom: '2rem' }}>
          {renderStepContent()}
        </div>

        {/* Navigation Buttons */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between',
          paddingTop: '1.5rem',
          borderTop: '1px solid var(--color-border)'
        }}>
          <button
            onClick={handleBack}
            disabled={currentStep === 0}
            style={{
              background: 'transparent',
              border: '1px solid var(--color-border)',
              borderRadius: '25px',
              padding: '0.75rem 1.5rem',
              color: currentStep === 0 ? 'var(--color-text-subtle)' : 'var(--color-text)',
              cursor: currentStep === 0 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <ArrowLeft size={18} /> Back
          </button>
          
          {currentStep < STEPS.length - 1 ? (
            <button
              onClick={handleNext}
              style={{
                background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
                color: 'black',
                border: 'none',
                padding: '0.75rem 1.5rem',
                borderRadius: '25px',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              {currentStep === 1 ? 'Review' : 'Continue'} <ArrowRight size={18} />
            </button>
          ) : null}
        </div>
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>

      {renderPinModal()}
    </div>
  );
}

export default DocumentBuilder;

