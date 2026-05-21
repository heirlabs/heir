import React, { useState, useEffect } from 'react';
import { Gift, Check, Clock, AlertCircle, Loader2 } from 'lucide-react';
import { API } from '../config';
import './RewardClaimButton.css';

const RewardClaimButton = ({ 
  rewardTier, 
  userPoints = 0, 
  onClaimSuccess, 
  onClaimError,
  onClick, // Optional onClick handler to override default claim behavior
  token, // Optional: use VIP token when on VIP dashboard
  className = ''
}) => {
  const [isChecking, setIsChecking] = useState(true);
  const [isClaiming, setIsClaiming] = useState(false);
  const [premiumStatus, setPremiumStatus] = useState(null);
  const [eligibility, setEligibility] = useState(null);
  const [error, setError] = useState(null);

  // Check premium status and eligibility on mount
  useEffect(() => {
    checkPremiumStatus();
  }, [userPoints, token]);

  const checkPremiumStatus = async () => {
    setIsChecking(true);
    setError(null);
    
    try {
      const authToken = token || localStorage.getItem('heir_waitlist_token');
      if (!authToken) {
        setError('Authentication required');
        return;
      }

      const response = await fetch(`${API.URL}/api/rewards/premium-status`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Failed to check premium status');
      }

      const data = await response.json();
      setPremiumStatus(data.premiumStatus);
      setEligibility(data.eligibility);
    } catch (err) {
      setError(err.message);
      console.error('Premium status check failed:', err);
    } finally {
      setIsChecking(false);
    }
  };

  const handleClaimPremium = async () => {
    if (!eligibility?.canClaim) return;
    
    setIsClaiming(true);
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

      // Refresh status after successful claim
      await checkPremiumStatus();

      if (onClaimSuccess) {
        onClaimSuccess(data);
      }

    } catch (err) {
      setError(err.message);
      if (onClaimError) {
        onClaimError(err);
      }
    } finally {
      setIsClaiming(false);
    }
  };

  // Don't render for non-premium tier
  if (rewardTier.points !== 500) {
    return null;
  }

  // Loading state
  if (isChecking) {
    return (
      <div className={`reward-claim-button checking ${className}`}>
        <Loader2 size={16} className="animate-spin" />
        <span>Checking status...</span>
      </div>
    );
  }

  // Already claimed - show status
  if (eligibility?.hasAlreadyClaimed) {
    const isActive = premiumStatus?.isActive;
    const isExpired = premiumStatus?.isExpired;
    const daysRemaining = premiumStatus?.daysRemaining || 0;

    return (
      <div className={`reward-claim-button claimed ${isExpired ? 'expired' : 'active'} ${className}`}>
        {isExpired ? (
          <>
            <Clock size={16} />
            <span>Premium Expired</span>
          </>
        ) : isActive ? (
          <>
            <Check size={16} />
            <span>Premium Active ({daysRemaining}d left)</span>
          </>
        ) : (
          <>
            <Check size={16} />
            <span>Premium Claimed</span>
          </>
        )}
      </div>
    );
  }

  // Insufficient points
  if (!eligibility?.hasEnoughPoints) {
    const pointsNeeded = eligibility?.pointsNeeded || 0;
    return (
      <div className={`reward-claim-button insufficient ${className}`}>
        <AlertCircle size={16} />
        <span>Need {pointsNeeded} more points</span>
      </div>
    );
  }

  // Can claim
  return (
    <button
      className={`reward-claim-button claimable ${className}`}
      onClick={onClick || handleClaimPremium}
      disabled={isClaiming || !eligibility?.canClaim}
    >
      {isClaiming ? (
        <>
          <Loader2 size={16} className="animate-spin" />
          <span>Claiming...</span>
        </>
      ) : (
        <>
          <Gift size={16} />
          <span>Claim Premium</span>
        </>
      )}
      {error && (
        <div className="error-message">
          {error}
        </div>
      )}
    </button>
  );
};

export default RewardClaimButton;