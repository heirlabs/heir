import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Gift, 
  CheckCircle, 
  AlertTriangle, 
  Loader2,
  Clock,
  Users,
  Shield,
  FileText,
  Phone,
  Infinity as InfinityIcon
} from 'lucide-react';
import { API } from '../config';
import './RewardClaimModal.css';

const RewardClaimModal = ({ 
  isOpen, 
  onClose, 
  userPoints = 0,
  onClaimSuccess,
  onClaimError,
  token // Optional: use VIP token when on VIP dashboard
}) => {
  const [step, setStep] = useState('confirm'); // 'confirm', 'claiming', 'success', 'error'
  const [claimResult, setClaimResult] = useState(null);
  const [error, setError] = useState(null);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep('confirm');
      setClaimResult(null);
      setError(null);
    }
  }, [isOpen]);

  const handleClaimPremium = async () => {
    setStep('claiming');
    setError(null);

    try {
      const authToken = token || localStorage.getItem('heir_waitlist_token');
      if (!authToken) {
        throw new Error('Authentication required');
      }

      const response = await fetch(`${API.URL}/api/rewards/claim-premium`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to claim premium');
      }

      setClaimResult(data);
      setStep('success');

      if (onClaimSuccess) {
        onClaimSuccess(data);
      }

    } catch (err) {
      setError(err.message);
      setStep('error');
      
      if (onClaimError) {
        onClaimError(err);
      }
    }
  };

  const handleClose = () => {
    if (step !== 'claiming') {
      onClose();
    }
  };

  const premiumBenefits = [
    { icon: InfinityIcon, title: 'Unlimited digital assets', description: 'No restrictions on asset types or quantity' },
    { icon: Users, title: 'Up to 5 beneficiaries', description: 'More beneficiaries vs 2 for basic plan' },
    { icon: Phone, title: 'Priority support', description: 'Faster customer service and dedicated assistance' },
    { icon: Shield, title: 'Military-grade security', description: 'Enhanced encryption and security measures' },
    { icon: FileText, title: 'Legal document templates', description: 'Professional templates for estate planning' },
    { icon: CheckCircle, title: 'Emergency access', description: 'Quick access features for urgent situations' }
  ];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div 
        className="reward-claim-modal-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={handleClose}
      >
        <motion.div 
          className="reward-claim-modal"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="modal-header">
            <div className="header-icon">
              {step === 'success' ? (
                <CheckCircle size={24} className="success-icon" />
              ) : step === 'error' ? (
                <AlertTriangle size={24} className="error-icon" />
              ) : (
                <Gift size={24} className="gift-icon" />
              )}
            </div>
            <h2 className="modal-title">
              {step === 'success' ? 'Premium Activated!' : 
               step === 'error' ? 'Claim Failed' :
               step === 'claiming' ? 'Claiming Premium...' :
               'Claim Premium Subscription'}
            </h2>
            {step !== 'claiming' && (
              <button className="close-button" onClick={handleClose}>
                <X size={20} />
              </button>
            )}
          </div>

          {/* Content */}
          <div className="modal-content">
            {/* Confirmation Step */}
            {step === 'confirm' && (
              <>
                <div className="confirmation-info">
                  <div className="points-info">
                    <span className="points-label">Using 500 points</span>
                    <span className="points-remaining">({userPoints - 500} will remain)</span>
                  </div>
                  <div className="duration-info">
                    <Clock size={16} />
                    <span>30 days of premium access</span>
                  </div>
                </div>

                <div className="benefits-section">
                  <h3>Premium Benefits</h3>
                  <div className="benefits-grid">
                    {premiumBenefits.map((benefit, index) => {
                      const Icon = benefit.icon;
                      return (
                        <div key={index} className="benefit-item">
                          <Icon size={18} />
                          <div>
                            <div className="benefit-title">{benefit.title}</div>
                            <div className="benefit-description">{benefit.description}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="modal-actions">
                  <button className="cancel-button" onClick={handleClose}>
                    Cancel
                  </button>
                  <button 
                    className="claim-button"
                    onClick={handleClaimPremium}
                    disabled={userPoints < 500}
                  >
                    <Gift size={16} />
                    Claim Premium (500 points)
                  </button>
                </div>
              </>
            )}

            {/* Claiming Step */}
            {step === 'claiming' && (
              <div className="claiming-content">
                <Loader2 size={48} className="claiming-spinner" />
                <p className="claiming-message">
                  Activating your premium subscription...
                </p>
                <p className="claiming-submessage">
                  This may take a few moments.
                </p>
              </div>
            )}

            {/* Success Step */}
            {step === 'success' && claimResult && (
              <div className="success-content">
                <div className="success-message">
                  <CheckCircle size={48} className="success-icon-large" />
                  <h3>Welcome to Premium!</h3>
                  <p>Your premium subscription is now active for 30 days.</p>
                </div>

                <div className="subscription-details">
                  <div className="detail-row">
                    <span>Plan:</span>
                    <span className="premium-badge">Premium</span>
                  </div>
                  <div className="detail-row">
                    <span>Duration:</span>
                    <span>{claimResult.subscription?.daysRemaining || 30} days</span>
                  </div>
                  <div className="detail-row">
                    <span>Points used:</span>
                    <span>{claimResult.pointsUsed}</span>
                  </div>
                  <div className="detail-row">
                    <span>Expires:</span>
                    <span>{new Date(claimResult.subscription?.expiresAt).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="modal-actions">
                  <button className="continue-button" onClick={handleClose}>
                    Continue
                  </button>
                </div>
              </div>
            )}

            {/* Error Step */}
            {step === 'error' && (
              <div className="error-content">
                <AlertTriangle size={48} className="error-icon-large" />
                <h3>Claim Failed</h3>
                <p className="error-message">{error}</p>

                <div className="modal-actions">
                  <button className="retry-button" onClick={() => setStep('confirm')}>
                    Try Again
                  </button>
                  <button className="close-button-action" onClick={handleClose}>
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default RewardClaimModal;