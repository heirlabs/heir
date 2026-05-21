import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { Clock, Shield, AlertTriangle, Activity, CheckCircle, ExternalLink, RefreshCw, XCircle, Bell, Settings } from 'lucide-react';
import { useAppKitAccount } from '@reown/appkit/react';
import NotificationPreferences from '../settings/NotificationPreferences';
import { API } from '../../config';
import { rateLimitedApiCall, pollingRateLimiter } from '../../utils/rateLimit';

const DeployedContractView = ({ contract, onClose }) => {
  const { address, isConnected } = useAppKitAccount();
  const [contractData, setContractData] = useState({
    owner: '',
    isActive: true,
    isTerminated: false,
    lastActivity: 0,
    lockupPeriod: 0,
    timeRemaining: 0
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [notification, setNotification] = useState(null);
  const [showNotificationSettings, setShowNotificationSettings] = useState(false);

  // Auto-dismiss notifications after 5 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Connect to contract
  const getContract = async (withSigner = false) => {
    if (!window.ethereum) return null;
    const provider = new ethers.BrowserProvider(window.ethereum);
    
    if (withSigner) {
      const signer = await provider.getSigner();
      return new ethers.Contract(contract.contractAddress, contract.abi, signer);
    }
    return new ethers.Contract(contract.contractAddress, contract.abi, provider);
  };

  const fetchContractData = async () => {
    const cacheKey = `contract-data-${contract.contractAddress}`;
    
    try {
      setIsLoading(true);
      
      await rateLimitedApiCall(
        cacheKey,
        async () => {
          const contractInstance = await getContract();
          if (!contractInstance) return;

          const [owner, isActive, isTerminated, lastActivity, lockupPeriod, timeRemaining] = await Promise.all([
            contractInstance.owner(),
            contractInstance.isActive(),
            contractInstance.isTerminated(),
            contractInstance.lastOwnerActivity(),
            contractInstance.defaultLockupPeriod(),
            contractInstance.timeUntilClaimable()
          ]);

          setContractData({
            owner,
            isActive,
            isTerminated,
            lastActivity: Number(lastActivity),
            lockupPeriod: Number(lockupPeriod),
            timeRemaining: Number(timeRemaining)
          });
        },
        pollingRateLimiter
      );
    } catch (error) {
      console.error("Failed to fetch contract data:", error);
      
      // If rate limited, silently skip
      if (!error.message?.includes('Rate limited')) {
        console.error("Contract data fetch error:", error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchContractData();
    // Poll every 2 minutes (reduced from 30s to prevent rate limiting)
    const interval = setInterval(fetchContractData, 120000);
    return () => clearInterval(interval);
  }, [contract]);

  // Actions
  const handleResetTimer = async () => {
    setIsProcessing(true);
    try {
      const contractInstance = await getContract(true);
      const tx = await contractInstance.resetTimer();
      await tx.wait();
      await fetchContractData();

      // Notify backend to reset reminder cycle
      try {
        await fetch(`${API.NOTIFICATIONS_CHECK_IN}/${contract.contractAddress}`, {
          method: 'POST',
          credentials: 'include'
        });
      } catch (notifyError) {
        // Don't fail the whole operation if notification reset fails
        console.warn('Failed to reset notification cycle:', notifyError);
      }

      setNotification({ type: 'success', message: "Dead Man's Switch reset successfully!" });
    } catch (error) {
      console.error("Reset failed:", error);
      setNotification({ type: 'error', message: "Failed to reset timer: " + error.message });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTerminate = async () => {
    if (!window.confirm("Are you sure? This will disable the contract and return all assets to you. This cannot be undone.")) return;
    
    setIsProcessing(true);
    try {
      const contractInstance = await getContract(true);
      const tx = await contractInstance.terminateContract();
      await tx.wait();
      await fetchContractData();
      setNotification({ type: 'success', message: "Contract terminated successfully." });
    } catch (error) {
      console.error("Termination failed:", error);
      setNotification({ type: 'error', message: "Failed to terminate contract: " + error.message });
    } finally {
      setIsProcessing(false);
    }
  };

  const isOwner = address && contractData.owner && address.toLowerCase() === contractData.owner.toLowerCase();

  const formatTime = (seconds) => {
    if (seconds <= 0) return "Ready to Claim";
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    return `${days}d ${hours}h`;
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200
    }} onClick={(e) => {
       if (e.target === e.currentTarget) onClose();
    }}>
      <div style={{ 
        width: '90%', maxWidth: '800px', maxHeight: '90vh', overflowY: 'auto',
        background: 'var(--color-bg)', borderRadius: '16px', border: '1px solid var(--color-border)',
        padding: '2rem', color: 'var(--color-text)'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '2rem' }}>
          <div>
            <h2 style={{ fontSize: '1.8rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              Contract Dashboard
              {contractData.isTerminated ? (
                <span style={{ fontSize: '0.8rem', background: '#ff4444', padding: '0.25rem 0.5rem', borderRadius: '4px' }}>Terminated</span>
              ) : contractData.isActive ? (
                <span style={{ fontSize: '0.8rem', background: '#4caf50', padding: '0.25rem 0.5rem', borderRadius: '4px' }}>Active</span>
              ) : (
                <span style={{ fontSize: '0.8rem', background: '#ff9800', padding: '0.25rem 0.5rem', borderRadius: '4px' }}>Inactive</span>
              )}
            </h2>
            <div style={{ fontFamily: 'monospace', opacity: 0.6, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {contract.contractAddress}
              <a href={`https://sepolia.etherscan.io/address/${contract.contractAddress}`} target="_blank" rel="noreferrer" style={{ color: '#cfb53b' }}>
                <ExternalLink size={14} />
              </a>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--color-text)', cursor: 'pointer', fontSize: '1.5rem' }}>×</button>
        </div>

        {/* Status Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
          {/* Dead Man's Switch Status */}
          <div style={{ background: 'var(--color-surface)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: '#cfb53b' }}>
              <Clock size={20} />
              <h3 style={{ fontSize: '1rem' }}>Time Until Claim</h3>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
              {isLoading ? '...' : formatTime(contractData.timeRemaining)}
            </div>
            <p style={{ opacity: 0.6, fontSize: '0.85rem', marginTop: '0.5rem' }}>
              Switch triggers if no activity for {formatTime(contractData.lockupPeriod)}
            </p>
          </div>

          {/* Activity Status */}
          <div style={{ background: 'var(--color-surface)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: '#4caf50' }}>
              <Activity size={20} />
              <h3 style={{ fontSize: '1rem' }}>Last Activity</h3>
            </div>
            <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>
              {isLoading ? '...' : new Date(contractData.lastActivity * 1000).toLocaleDateString()}
            </div>
            <div style={{ fontSize: '1rem', opacity: 0.8 }}>
              {isLoading ? '...' : new Date(contractData.lastActivity * 1000).toLocaleTimeString()}
            </div>
          </div>
        </div>

        {/* Notification Reminder Info */}
        {isOwner && !contractData.isTerminated && (
          <div style={{
            background: 'rgba(207, 181, 59, 0.1)',
            padding: '1.5rem',
            borderRadius: '12px',
            border: '1px solid rgba(207, 181, 59, 0.3)',
            marginBottom: '1.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Bell size={20} color="#cfb53b" />
              <div>
                <strong>Check-In Reminders</strong>
                <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.7 }}>
                  Get notified before your timer expires
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowNotificationSettings(true)}
              style={{
                background: 'rgba(207, 181, 59, 0.2)',
                border: '1px solid rgba(207, 181, 59, 0.5)',
                color: '#cfb53b',
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.9rem'
              }}
            >
              <Settings size={16} />
              Configure
            </button>
          </div>
        )}

        {/* Owner Actions */}
        {isOwner && !contractData.isTerminated && (
          <div style={{ background: 'rgba(33, 150, 243, 0.1)', padding: '2rem', borderRadius: '12px', border: '1px solid rgba(33, 150, 243, 0.3)' }}>
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Shield size={20} /> Owner Controls
            </h3>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <button
                onClick={handleResetTimer}
                disabled={isProcessing}
                className="btn btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#2196f3', border: 'none' }}
              >
                {isProcessing ? <RefreshCw size={18} className="animate-spin" /> : <RefreshCw size={18} />}
                Check In (Reset Timer)
              </button>

              <button
                onClick={handleTerminate}
                disabled={isProcessing}
                className="btn btn-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#ff4444', borderColor: '#ff4444' }}
              >
                <XCircle size={18} />
                Terminate Contract
              </button>
            </div>
            <p style={{ marginTop: '1rem', opacity: 0.7, fontSize: '0.9rem' }}>
              <strong>Check In:</strong> Proves you are alive and resets the countdown.<br/>
              <strong>Terminate:</strong> Cancels the contract and returns all assets to your wallet.
            </p>
          </div>
        )}

        {/* Beneficiary View (if not owner) */}
        {!isOwner && (
           <div style={{ padding: '2rem', textAlign: 'center', opacity: 0.7 }}>
             <Shield size={48} style={{ marginBottom: '1rem' }} />
             <p>You are viewing this contract as a guest or beneficiary.</p>
             <p>Only the owner can reset the timer or terminate the contract.</p>
           </div>
        )}

        {/* Notification */}
        {notification && (
          <div style={{
            position: 'fixed',
            bottom: '2rem',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '1rem 2rem',
            borderRadius: '8px',
            background: notification.type === 'success' ? 'rgba(34, 197, 94, 0.9)' : 'rgba(239, 68, 68, 0.9)',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            zIndex: 300
          }}>
            {notification.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
            {notification.message}
          </div>
        )}
      </div>

      {/* Notification Settings Modal */}
      {showNotificationSettings && (
        <NotificationPreferences
          contractAddress={contract.contractAddress}
          network={contract.network}
          onClose={() => setShowNotificationSettings(false)}
          onSave={() => {
            // Could refresh something here if needed
          }}
        />
      )}
    </div>
  );
};

export default DeployedContractView;

