import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAppKitAccount, useAppKitNetwork, useAppKitProvider } from '@reown/appkit/react';
import { useSignMessage, useAccount } from 'wagmi';
import { Shield, Plus, FileText, Lock, Key, Eye, EyeOff, CheckCircle, FolderOpen, User, Wallet, Box, Scale, Sparkles, TrendingUp, DollarSign, HelpCircle } from 'lucide-react';
import CustomConnectButton from '../components/CustomConnectButton';
import { VaultService } from '../services/vault';
import ProfileModal from '../components/ProfileModal';
import DeployedContractView from '../components/deployment/DeployedContractView';
import LocalTestMenu from '../components/LocalTestMenu';
import DrawerNavigation from '../components/dashboard/DrawerNavigation';
import { API } from '../config';
import useErrorHandler from '../hooks/useErrorHandler';
import Toast from '../components/common/Toast';
import SectionErrorBoundary from '../components/common/SectionErrorBoundary';
import ConsentModal from '../components/ConsentModal';
import DashboardTour from '../components/onboarding/DashboardTour';
import TourErrorBoundary from '../components/onboarding/TourErrorBoundary';
import TutorialModal from '../components/onboarding/TutorialModal';
import { useDashboardOnboarding } from '../hooks/useDashboardOnboarding';
import { useTheme } from '../providers/ThemeProvider';
import { useTutorial, TUTORIAL_TYPES } from '../components/tutorials/TutorialSystem';

// Lazy load section components
const Drafts = lazy(() => import('./DraftsEnhanced')); // Using enhanced version with folders
const Memoir = lazy(() => import('./Memoir'));
// Phase 1: Core Estate Planning Features
const ContractBuilder = lazy(() => import('./ContractBuilder'));
const LegalDocuments = lazy(() => import('./LegalDocuments'));
const FounderBuilder = lazy(() => import('./FounderBuilder'));
const FilingDashboard = lazy(() => import('./FilingDashboard'));
const Recovery = lazy(() => import('./Recovery'));
const ActuarialPage = lazy(() => import('./ActuarialPage'));
const AuditLogs = lazy(() => import('../components/dashboard/AuditLogs'));

function Dashboard() {
  const { address, isConnected } = useAppKitAccount();
  const { caipNetwork } = useAppKitNetwork();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { theme } = useTheme();
  const { startTutorial, isTutorialCompleted } = useTutorial();
  
  // Get current section from URL params with validation
  const validSections = ['overview', 'drafts', 'memoir', 'builder', 'legal-documents', 'founder', 'filings', 'recovery', 'actuarial', 'settings'];
  const requestedSection = searchParams.get('section') || 'overview';
  const currentSection = validSections.includes(requestedSection) ? requestedSection : 'overview';

  // Get providers for both EVM (wagmi) and Solana
  const { isConnected: isEvmConnected } = useAccount(); // wagmi hook to check EVM connector
  const { walletProvider: solanaProvider } = useAppKitProvider('solana');

  // Determine if current connection is Solana (Solana addresses are base58, typically 32-44 chars, no 0x prefix)
  const isSolanaWallet = useMemo(() => {
    if (!address || !caipNetwork) return false;
    // Check if network name includes 'solana' or address doesn't start with '0x'
    const networkName = caipNetwork?.name?.toLowerCase() || '';
    const chainId = caipNetwork?.id;
    return networkName.includes('solana') ||
           chainId === 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp' || // mainnet
           chainId === 'solana:4uhcVJyU9pJkvQyS88uRDiswHXSCkY3z' || // devnet
           (!address.startsWith('0x') && address.length >= 32 && address.length <= 44);
  }, [address, caipNetwork]);

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [vaults, setVaults] = useState([]); // List of vault metadata
  const [deployedContracts, setDeployedContracts] = useState([]); // Deployed contracts
  const [selectedContract, setSelectedContract] = useState(null); // For interaction view
  const [profile, setProfile] = useState(null);
  const [sessionLoaded, setSessionLoaded] = useState(false); // Track whether session data has been loaded
  const [wallets, setWallets] = useState([]); // Linked wallets
  const [isLoading, setIsLoading] = useState(false);
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [isNewUser, setIsNewUser] = useState(false);
  const { notification, handleError, hideNotification } = useErrorHandler();
  const [hasPin, setHasPin] = useState(false);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [weeklyProtection, setWeeklyProtection] = useState(null);
  const [weeklyLoading, setWeeklyLoading] = useState(false);
  const [weeklyError, setWeeklyError] = useState('');
  const [weeklySuccess, setWeeklySuccess] = useState('');

  // Create New Plan State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');

  // Pending action after re-unlock (when PIN lost from memory on page reload)
  const [pendingAction, setPendingAction] = useState(null);

  // Profile Modal - declared before useEffects that reference setShowProfileModal
  const [showProfileModal, setShowProfileModal] = useState(false);

  // VIP Professional status
  const [vipStatus, setVipStatus] = useState(null);
  
  // Consent modal state
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  
  // Tutorial modal state
  const [showTutorialModal, setShowTutorialModal] = useState(false);

  // Dashboard tour hook
  const { restart: restartTour } = useDashboardOnboarding();

  // Navigation guard - check if user can access section
  const canAccessSection = (section) => {
    switch (section) {
      case 'overview':
        return true; // Always accessible if logged in
      
      case 'drafts':
      case 'memoir':
      case 'builder':
      case 'recovery':
        return !!profile; // Requires profile to be set up
      
      case 'legal-documents':
      case 'founder':
      case 'filings':
        return !!profile; // Requires profile for legal services
      
      case 'actuarial':
        return !!profile; // Requires profile for actuarial analysis
      
      case 'settings':
        return !!profile;

      default:
        return false;
    }
  };

  // Section navigation handler with authentication checks
  const navigateToSection = (section) => {
    // Check if user can access this section
    if (!canAccessSection(section)) {
      let errorMessage = 'Access denied';
      
      if (!profile?.firstName) {
        errorMessage = 'Please complete your profile to access this section';
        setShowProfileModal(true);
      } else if (section === 'vip' && !vipStatus?.eligible) {
        errorMessage = 'VIP access required for this section';
      } else {
        errorMessage = `You don't have permission to access ${section}`;
      }
      
      handleError(new Error(errorMessage), {
        context: { action: 'navigationGuard', section, hasProfile: !!profile?.firstName },
        silent: false
      });
      return;
    }

    const newParams = new URLSearchParams(searchParams);
    if (section === 'overview') {
      newParams.delete('section');
    } else {
      newParams.set('section', section);
    }
    // Use push navigation for proper browser history
    setSearchParams(newParams, { replace: false });
  };

  // Back to dashboard handler
  const backToDashboard = () => {
    navigateToSection('overview');
  };

  // Handle invalid section URLs and access control
  // Wait for session to be loaded before checking access control to avoid false negatives
  useEffect(() => {
    if (!sessionLoaded) return; // Don't check access until session data is loaded

    const requestedSection = searchParams.get('section');

    if (requestedSection && !validSections.includes(requestedSection)) {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('section');
      setSearchParams(newParams, { replace: true });

      handleError(new Error(`Section "${requestedSection}" not found`), {
        context: { action: 'invalidSection', section: requestedSection },
        silent: false
      });
      return;
    }

    if (requestedSection && !canAccessSection(requestedSection)) {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('section');
      setSearchParams(newParams, { replace: true });

      if (!profile?.firstName) {
        setShowProfileModal(true);
        handleError(new Error('Please complete your profile to access this section'), {
          context: { action: 'accessDenied', section: requestedSection, hasProfile: false },
          silent: false
        });
      } else {
        handleError(new Error(`You don't have permission to access ${requestedSection}`), {
          context: { action: 'accessDenied', section: requestedSection, hasProfile: true },
          silent: false
        });
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, profile?.firstName, sessionLoaded]);

  // Update document title based on current section
  useEffect(() => {
    const sectionTitles = {
      overview: 'Dashboard',
      drafts: 'My Drafts',
      memoir: 'Memoir',
      builder: 'Contract Builder',
      'legal-documents': 'Legal Documents',
      founder: 'Founder Planning',
      filings: 'Government Filings',
      recovery: 'Recovery',
      actuarial: 'Actuarial Analysis'
    };
    
    const title = sectionTitles[currentSection] || 'Dashboard';
    document.title = `${title} | HEIR Protocol`;
  }, [currentSection]);

  // Check for create parameter to show modal
  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      setShowCreateModal(true);
      // Remove the parameter from URL to avoid re-opening modal on refresh
      navigate('/dashboard', { replace: true });
    }
  }, [searchParams, navigate]);

  // Check if session exists on load
  useEffect(() => {
    let mounted = true;

    const loadSessionData = async () => {
      const user = VaultService.user;
      if (!user) {
        navigate('/'); // Redirect to login if no session
        return;
      }

      // User logged in via email
      setProfile(user.profile);
      setWallets(user.wallets || []);
      setUserEmail(user.email || '');
      if (mounted) setSessionLoaded(true);
      
      // Check if vault is already unlocked (persisted across token refreshes)
      if (VaultService.isVaultUnlocked()) {
        // Validate with server to ensure vault unlock is still valid
        VaultService.validateVaultUnlock().then(isValid => {
          if (mounted && isValid) {
            setIsUnlocked(true);
            // Load vaults and profile from cache or reload without requiring PIN
            const cachedVaults = VaultService.getCachedVaults();
            const cachedProfile = VaultService.getCachedProfile();
            if (cachedVaults) {
              setVaults(cachedVaults);
            }
            if (cachedProfile) {
              setProfile(prev => cachedProfile || prev);
            }
          } else if (mounted) {
            // Server invalidated unlock status, user needs to re-enter PIN
            setIsUnlocked(false);
          }
        }).catch(err => {
          if (mounted) {
            console.warn('Vault validation failed:', err);
            // On validation error, assume unlocked but don't load cache
            setIsUnlocked(VaultService.isVaultUnlocked());
          }
        });
      }

      // Check consent status
      try {
        const consentResponse = await fetch(`${API.URL}/api/user/consent`, {
          credentials: 'include'
        });
        if (consentResponse.ok) {
          const consentData = await consentResponse.json();
          if (!consentData.hasConsented) {
            setShowConsentModal(true);
          }
        }
      } catch (err) {
        console.error('Failed to check consent:', err);
      }

      try {
        // Check if they have a PIN set
        const hasPinSet = await VaultService.checkHasPin();
        if (mounted) {
          setHasPin(hasPinSet);
        }

        // Check VIP eligibility (for advisors)
        try {
          const vipResponse = await fetch(`${API.VIP}/me`, {
            credentials: 'include'
          });
          if (vipResponse.ok && mounted) {
            const vipData = await vipResponse.json();
            setVipStatus(vipData);
          }
        } catch {
          // Silently fail - user may not be an advisor
        }
      } catch (err) {
        if (mounted) {
          await handleError(err, { context: { action: 'loadSessionData' }, silent: true });
        }
      }
    };

    loadSessionData();

    return () => {
      mounted = false;
    };
  }, [navigate]);

  // Load deployed contracts when address changes or unlocked
  useEffect(() => {
    let mounted = true;

    const loadDeployedContracts = async () => {
      if (address) {
        try {
          // Fetch from backend
          const response = await fetch(`${API.CONTRACTS}/user/${address}`);
          if (!mounted) return;

          if (response.ok) {
            const data = await response.json();
            if (mounted) {
              setDeployedContracts(data.contracts || []);
            }
          }
        } catch (err) {
          // Silently handle error - contracts may not exist yet
          await handleError(err, { context: { action: 'loadContracts', address }, silent: true });
          if (mounted) {
            setDeployedContracts([]);
          }
        }
      }
    };

    if (address) {
      loadDeployedContracts();
    }

    return () => {
      mounted = false;
    };
  }, [address]);

  useEffect(() => {
    if (isUnlocked) {
      loadWeeklyProtection();
    }
  }, [isUnlocked]);

  const handleUnlock = async () => {
    if (pin.length !== 4) {
      setError('PIN must be 4 digits');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // Load all vaults metadata first
      const result = await VaultService.loadAllVaults(pin);

      if (result.isNewPin) {
        setIsNewUser(true);
        setHasPin(true);
        setTimeout(() => setIsNewUser(false), 3000);
      }

      setVaults(result.vaults || []);
      setProfile(result.profile || null);

      setIsUnlocked(true);
      setShowUnlockModal(false);

      // Execute any pending action that triggered re-unlock
      if (pendingAction) {
        const action = pendingAction;
        setPendingAction(null);
        if (action.type === 'create') {
          // Resume plan creation after re-unlock
          navigate('/estate/new', {
            state: { newPlanName: action.name, pin }
          });
        } else if (action.type === 'open') {
          // Resume opening a draft after re-unlock
          try {
            const vault = await VaultService.loadVault(pin, action.id);
            navigate(vault.data ? "/builder" : "/estate/new", {
              state: { formData: vault.data, vaultId: vault.id, vaultName: vault.name }
            });
          } catch (loadErr) {
            await handleError(loadErr, { context: { action: 'openVault', vaultId: action.id } });
            setError('Failed to open plan after unlock. Please try again.');
          }
        }
        return; // Skip profile prompt when executing pending action
      }

      // Prompt for profile if empty
      if (!result.profile || !result.profile.firstName) {
        setTimeout(() => setShowProfileModal(true), 500);
      }
    } catch (err) {
      await handleError(err, { context: { action: 'unlockVault' } });
      setError("Invalid PIN or network error");
      // Don't close modal on error so user can retry
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreatePlan = async () => {
    if (!newPlanName.trim()) {
      setError('Please enter a plan name');
      return;
    }

    // If PIN not in memory (e.g. after page reload), prompt re-unlock
    if (!pin || pin.length !== 4) {
      setPendingAction({ type: 'create', name: newPlanName.trim() });
      setShowCreateModal(false);
      setShowUnlockModal(true);
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // Navigate to jurisdiction selector with plan name and PIN
      navigate('/estate/new', {
        state: {
          newPlanName: newPlanName.trim(),
          pin: pin
        }
      });
      setShowCreateModal(false);
      setNewPlanName('');
    } catch (err) {
      await handleError(err, { context: { action: 'createPlan' } });
      setError('Failed to create plan. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeletePlan = async (id, e) => {
    e.stopPropagation(); // Prevent opening the plan
    if (!window.confirm("Are you sure you want to scrap this plan? This cannot be undone.")) return;

    try {
      await VaultService.deleteVault(pin, id);
      setVaults(vaults.filter(v => v.id !== id));
    } catch (err) {
      await handleError(err, { context: { action: 'deleteVault', vaultId: id } });
    }
  };

  const openPlan = async (id) => {
    // If PIN not in memory (e.g. after page reload), prompt re-unlock
    if (!pin || pin.length !== 4) {
      setPendingAction({ type: 'open', id });
      setShowUnlockModal(true);
      return;
    }

    setIsLoading(true);
    try {
      const result = await VaultService.loadVault(pin, id);
      // Navigate to builder with loaded data
      navigate(result.data ? "/builder" : "/estate/new", {
        state: {
          formData: result.data,
          vaultId: result.id,
          vaultName: result.name
        }
      });
    } catch (err) {
      await handleError(err, { context: { action: 'openVault', vaultId: id } });
      setError('Failed to open plan. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const { signMessageAsync } = useSignMessage();
  const [linkWalletStatus, setLinkWalletStatus] = useState({ loading: false, error: null, success: false });
  const [unlinkingWallet, setUnlinkingWallet] = useState(null); // Tracks which wallet is being unlinked

  // Helper function to sign message based on wallet type
  const signMessage = async (message) => {
    if (isSolanaWallet) {
      // Use Solana provider for signing
      if (!solanaProvider) {
        throw new Error('Solana wallet provider not available');
      }
      const encodedMessage = new TextEncoder().encode(message);
      const signatureBytes = await solanaProvider.signMessage(encodedMessage);
      // Convert to hex string for backend verification
      return Buffer.from(signatureBytes).toString('hex');
    } else {
      // Use wagmi for EVM signing
      if (!isEvmConnected) {
        throw new Error('EVM wallet connector not connected. Please reconnect your wallet.');
      }
      return await signMessageAsync({ message });
    }
  };

  const handleLinkWallet = async () => {
    if (!address || !isConnected) return;

    setLinkWalletStatus({ loading: true, error: null, success: false });

    try {
      // Request signature to verify wallet ownership
      const message = `Link wallet to Heir Protocol\n\nWallet: ${address}\nTimestamp: ${Date.now()}`;
      const signature = await signMessage(message);
      const chainType = isSolanaWallet ? 'solana' : (caipNetwork?.name || 'evm');

      const result = await VaultService.linkWallet(address, chainType, signature, message);
      if (result.success) {
        setWallets(result.wallets);
        setLinkWalletStatus({ loading: false, error: null, success: true });
        // Refresh session to ensure consistency
        await VaultService.checkSession().then(user => {
           if (user && user.wallets) setWallets(user.wallets);
        });

        // Clear success message after 3 seconds
        setTimeout(() => setLinkWalletStatus(prev => ({ ...prev, success: false })), 3000);
      } else {
        setLinkWalletStatus({ loading: false, error: result.message || "Failed to link wallet", success: false });
      }
    } catch (err) {
      await handleError(err, { context: { action: 'linkWallet', address, isSolana: isSolanaWallet } });
      setLinkWalletStatus({
        loading: false,
        error: err.message?.includes('rejected') ? "Signature request was rejected" : (err.message || "Error linking wallet"),
        success: false
      });
    }
  };

  const handleUnlinkWallet = async (walletAddress) => {
    if (!window.confirm(`Are you sure you want to unlink wallet ${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}? You can re-link it later.`)) {
      return;
    }

    setUnlinkingWallet(walletAddress);

    try {
      const result = await VaultService.unlinkWallet(walletAddress);
      if (result.success) {
        setWallets(result.wallets);
      } else {
        alert(result.error || "Failed to unlink wallet");
      }
    } catch (err) {
      await handleError(err, { context: { action: 'unlinkWallet', walletAddress } });
    } finally {
      setUnlinkingWallet(null);
    }
  };

  const handleProfileSave = (newProfile) => {
    setProfile(newProfile);
  };

  const handleLogout = async () => {
    try {
      await VaultService.logout();
      navigate('/');
    } catch (err) {
      await handleError(err, { context: { action: 'logout' }, silent: true });
      // Navigate anyway since local state is cleared
      navigate('/');
    }
  };

  const handlePinChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 4);
    setPin(value);
    setError('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && pin.length === 4) {
      handleUnlock();
    }
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return '—';
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('en-US');
  };

  const loadWeeklyProtection = async () => {
    setWeeklyLoading(true);
    setWeeklyError('');
    try {
      const data = await VaultService.getWeeklyProtection();
      setWeeklyProtection(data);
    } catch (err) {
      await handleError(err, { context: { action: 'loadWeeklyProtection' }, silent: true });
      setWeeklyError(err.message || 'Failed to load weekly protection status');
    } finally {
      setWeeklyLoading(false);
    }
  };

  const handleWeeklyTopUp = async (amount) => {
    setWeeklyLoading(true);
    setWeeklyError('');
    setWeeklySuccess('');
    try {
      const result = await VaultService.topUpWeeklyCredits(amount);
      setWeeklyProtection((prev) => prev ? ({
        ...prev,
        billing: {
          ...prev.billing,
          credits: result.balance
        }
      }) : prev);
      setWeeklySuccess(`Added ${result.addedCredits} credits.`);
    } catch (err) {
      await handleError(err, { context: { action: 'topUpWeeklyCredits' }, silent: true });
      setWeeklyError(err.message || 'Failed to top up credits');
    } finally {
      setWeeklyLoading(false);
    }
  };

  const handleToggleAutoReload = async () => {
    if (!weeklyProtection) return;
    setWeeklyLoading(true);
    setWeeklyError('');
    setWeeklySuccess('');
    try {
      const result = await VaultService.toggleWeeklyAutoReload(!weeklyProtection.billing.autoReload);
      setWeeklyProtection((prev) => prev ? ({
        ...prev,
        billing: {
          ...prev.billing,
          autoReload: result.autoReload
        }
      }) : prev);
      setWeeklySuccess(result.autoReload ? 'Auto-reload enabled.' : 'Auto-reload disabled.');
    } catch (err) {
      await handleError(err, { context: { action: 'toggleWeeklyAutoReload' }, silent: true });
      setWeeklyError(err.message || 'Failed to update auto-reload');
    } finally {
      setWeeklyLoading(false);
    }
  };

  const handleWeeklyCheckIn = async () => {
    setWeeklyLoading(true);
    setWeeklyError('');
    setWeeklySuccess('');
    try {
      const result = await VaultService.checkInWeeklyProtection();
      setWeeklyProtection((prev) => prev ? ({
        ...prev,
        billing: {
          ...prev.billing,
          credits: result.credits
        },
        subscription: {
          ...prev.subscription,
          status: result.status,
          nextBillingDate: result.nextBillingDate,
          lastCheckIn: result.lastCheckIn,
          streakWeeks: result.streakWeeks
        }
      }) : prev);
      setWeeklySuccess('Weekly protection confirmed.');
    } catch (err) {
      await handleError(err, { context: { action: 'weeklyCheckIn' }, silent: true });
      setWeeklyError(err.message || 'Failed to confirm weekly protection');
    } finally {
      setWeeklyLoading(false);
    }
  };

  const isWalletLinked = address && wallets.some(w => w.address.toLowerCase() === address.toLowerCase());
  const legacySteps = [
    { id: 'pin', label: 'Vault secured', done: hasPin },
    { id: 'profile', label: 'Profile complete', done: !!profile?.firstName },
    { id: 'plan', label: 'First estate plan', done: vaults.length > 0 },
    { id: 'checkin', label: 'Weekly check-in', done: !!weeklyProtection?.subscription?.lastCheckIn },
  ];
  const legacyProgress = Math.round(
    (legacySteps.filter((step) => step.done).length / legacySteps.length) * 100
  );

  const totalEstateValue = useMemo(() => {
    const contractValue = deployedContracts.reduce((sum, c) => sum + (c.totalValue || 0), 0);
    const draftValue = vaults.reduce((sum, v) => sum + (v.estimatedValue || 0), 0);
    return contractValue + draftValue;
  }, [deployedContracts, vaults]);

  const overviewStats = useMemo(() => [
    {
      label: 'Total Estate Value',
      value: totalEstateValue > 0 ? `$${totalEstateValue.toLocaleString()}` : '—',
      icon: <DollarSign size={20} color="var(--color-accent)" />,
      trend: null
    },
    {
      label: 'Active Contracts',
      value: deployedContracts.length.toString(),
      icon: <Box size={20} color="var(--color-success)" />,
      trend: null
    },
    {
      label: 'Draft Plans',
      value: vaults.length.toString(),
      icon: <FileText size={20} color="var(--color-accent)" />,
      trend: null
    },
    {
      label: 'Legacy Progress',
      value: `${legacyProgress}%`,
      icon: <TrendingUp size={20} color={legacyProgress === 100 ? 'var(--color-success)' : 'var(--color-accent)'} />,
      trend: legacyProgress >= 75 ? 'up' : 'stable'
    }
  ], [totalEstateValue, deployedContracts.length, vaults.length, legacyProgress]);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, var(--color-bg) 0%, var(--color-bg-secondary) 100%)',
      color: 'var(--color-text)',
      fontFamily: 'Inter, sans-serif',
      position: 'relative'
    }}>
      <DrawerNavigation 
        onLogout={handleLogout}
        profile={profile}
        isUnlocked={isUnlocked}
        vipStatus={vipStatus}
        onCreatePlan={() => setShowCreateModal(true)}
      />
      <Toast notification={notification} onClose={hideNotification} />

      <div style={{
        padding: '2rem',
        paddingLeft: 'clamp(2rem, 6vw, 6rem)',
        maxWidth: '1400px',
        margin: '0 auto'
      }}>
        {/* Modern Header */}
        <header className="dashboard-header" style={{ marginBottom: '3rem', paddingTop: '1rem' }}>
          <div style={{ marginBottom: '1.5rem' }}>
            <h1 style={{ 
              fontSize: 'clamp(2rem, 4vw, 2.5rem)', 
              marginBottom: '0.5rem',
              background: 'linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-strong) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              Welcome back, {profile?.firstName || 'Heir'}
            </h1>
            <p style={{ opacity: 0.6, fontSize: '1rem', maxWidth: '500px' }}>
              Your digital legacy command center
            </p>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            {isUnlocked && (
              <span style={{
                color: 'var(--color-success)',
                fontSize: '0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                background: 'var(--color-status-green-bg)',
                padding: '0.5rem 1rem',
                borderRadius: '20px',
                border: '1px solid var(--color-status-green-border)'
              }}>
                <Shield size={14} /> Vault Secured
              </span>
            )}
            <CustomConnectButton />
            <LocalTestMenu />
          </div>
        </header>

        {/* Overview Dashboard Cards */}
        {isUnlocked && (
          <div className="dashboard-overview-stats" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1.5rem',
            marginBottom: '3rem'
          }}>
            {overviewStats.map((stat, index) => (
              <div key={index} style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-surface-strong)',
                borderRadius: '16px',
                padding: '1.5rem',
                position: 'relative',
                overflow: 'hidden'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '0.75rem'
                }}>
                  <span style={{ 
                    opacity: 0.7, 
                    fontSize: '0.85rem',
                    fontWeight: '500'
                  }}>
                    {stat.label}
                  </span>
                  {stat.icon}
                </div>
                <div style={{
                  fontSize: '1.8rem',
                  fontWeight: '600',
                  color: 'var(--color-text)'
                }}>
                  {stat.value}
                </div>
                {stat.trend && (
                  <div style={{
                    position: 'absolute',
                    top: '0.75rem',
                    right: '0.75rem',
                    color: stat.trend === 'up' ? 'var(--color-success)' : 'var(--color-accent)',
                    fontSize: '0.8rem'
                  }}>
                    <TrendingUp size={12} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Quick Actions Bar */}
        {isUnlocked && (
          <div className="dashboard-quick-actions" style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-surface-strong)',
            borderRadius: '16px',
            padding: '1.5rem',
            marginBottom: '3rem'
          }}>
            <div style={{ 
              display: 'flex', 
              flexWrap: 'wrap', 
              gap: '1rem',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', marginBottom: '0.5rem' }}>Quick Actions</h3>
                <p style={{ opacity: 0.6, fontSize: '0.9rem', margin: 0 }}>
                  Most common tasks at your fingertips
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button
                  className="dashboard-new-plan-button"
                  onClick={() => setShowCreateModal(true)}
                  style={{
                    background: 'linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-strong) 100%)',
                    border: 'none',
                    color: 'var(--color-text)',
                    padding: '0.7rem 1.2rem',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.9rem'
                  }}
                >
                  <Plus size={16} /> New Plan
                </button>
                <button
                  onClick={() => navigateToSection('drafts')}
                  disabled={!canAccessSection('drafts')}
                  style={{
                    background: currentSection === 'drafts' ? 'var(--color-chart-blue)' : 'var(--color-chart-blue-bg)',
                    border: '1px solid var(--color-chart-blue-border)',
                    color: currentSection === 'drafts' ? '#fff' : 'var(--color-chart-blue)',
                    padding: '0.7rem 1.2rem',
                    borderRadius: '12px',
                    cursor: canAccessSection('drafts') ? 'pointer' : 'not-allowed',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.9rem',
                    opacity: canAccessSection('drafts') ? 1 : 0.5
                  }}
                  title={!canAccessSection('drafts') ? 'Complete your profile to access drafts' : ''}
                >
                  <FolderOpen size={16} /> My Drafts
                </button>
                <button
                  onClick={() => navigateToSection('memoir')}
                  disabled={!canAccessSection('memoir')}
                  style={{
                    background: currentSection === 'memoir' ? 'var(--color-chart-pink)' : 'var(--color-chart-pink-bg)',
                    border: '1px solid var(--color-chart-pink-border)',
                    color: currentSection === 'memoir' ? '#fff' : 'var(--color-chart-pink)',
                    padding: '0.7rem 1.2rem',
                    borderRadius: '12px',
                    cursor: canAccessSection('memoir') ? 'pointer' : 'not-allowed',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.9rem',
                    opacity: canAccessSection('memoir') ? 1 : 0.5
                  }}
                  title={!canAccessSection('memoir') ? 'Complete your profile to access memoir' : ''}
                >
                  <Sparkles size={16} /> Memoir
                </button>
                <button
                  onClick={() => setShowCreateModal(true)}
                  disabled={!canAccessSection('builder')}
                  style={{
                    background: 'var(--color-chart-green-bg)',
                    border: '1px solid var(--color-chart-green-border)',
                    color: 'var(--color-chart-green)',
                    padding: '0.7rem 1.2rem',
                    borderRadius: '12px',
                    cursor: canAccessSection('builder') ? 'pointer' : 'not-allowed',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.9rem',
                    opacity: canAccessSection('builder') ? 1 : 0.5
                  }}
                  title={!canAccessSection('builder') ? 'Complete your profile to access contract builder' : 'Create a new estate plan'}
                >
                  <FileText size={16} /> Builder
                </button>
                <button
                  onClick={() => navigateToSection('legal-documents')}
                  disabled={!canAccessSection('legal-documents')}
                  style={{
                    background: currentSection === 'legal-documents' ? 'var(--color-chart-orange)' : 'var(--color-chart-orange-bg)',
                    border: '1px solid var(--color-chart-orange-border)',
                    color: currentSection === 'legal-documents' ? '#fff' : 'var(--color-chart-orange)',
                    padding: '0.7rem 1.2rem',
                    borderRadius: '12px',
                    cursor: canAccessSection('legal-documents') ? 'pointer' : 'not-allowed',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.9rem',
                    opacity: canAccessSection('legal-documents') ? 1 : 0.5
                  }}
                  title={!canAccessSection('legal-documents') ? 'Complete your profile to access legal documents' : ''}
                >
                  <Scale size={16} /> Legal
                </button>
                <button
                  onClick={handleWeeklyCheckIn}
                  disabled={!isUnlocked || weeklyLoading}
                  style={{
                    background: 'var(--color-status-green-bg)',
                    border: '1px solid var(--color-status-green-border)',
                    color: 'var(--color-success)',
                    padding: '0.7rem 1.2rem',
                    borderRadius: '12px',
                    cursor: (!isUnlocked || weeklyLoading) ? 'not-allowed' : 'pointer',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.9rem',
                    opacity: (!isUnlocked || weeklyLoading) ? 0.6 : 1
                  }}
                >
                  <Shield size={16} /> {weeklyLoading ? 'Checking...' : 'Check In'}
                </button>
                <button
                  onClick={() => {
                    setShowTutorialModal(true);
                    // Also start the interactive dashboard tutorial
                    if (!isTutorialCompleted(TUTORIAL_TYPES.DASHBOARD)) {
                      setTimeout(() => startTutorial(TUTORIAL_TYPES.DASHBOARD), 500);
                    }
                  }}
                  style={{
                    background: 'var(--color-chart-purple-bg)',
                    border: '1px solid var(--color-chart-purple-border)',
                    color: 'var(--color-chart-purple)',
                    padding: '0.7rem 1.2rem',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.9rem'
                  }}
                >
                  <HelpCircle size={16} /> Tutorial
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Compact Wallet Connection Status */}
        {isUnlocked && profile?.firstName && (
          <div className="dashboard-wallet-section" style={{
            background: theme === 'dark' ? 'rgba(207, 181, 59, 0.05)' : 'rgba(154, 124, 21, 0.05)',
            border: `1px solid ${theme === 'dark' ? 'rgba(207, 181, 59, 0.15)' : 'rgba(154, 124, 21, 0.15)'}`,
            padding: '1rem 1.5rem',
            borderRadius: '12px',
            marginBottom: '3rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Wallet size={18} color="var(--color-accent)" />
              <div>
                {isConnected ? (
                  <>
                    <span style={{ fontWeight: '500' }}>
                      {isWalletLinked ? 'Wallet Linked' : 'Wallet Connected'}
                    </span>
                    <div style={{ fontSize: '0.8rem', opacity: 0.7, fontFamily: 'monospace' }}>
                      {address.slice(0, 6)}...{address.slice(-4)}
                    </div>
                  </>
                ) : (
                  <span style={{ opacity: 0.8 }}>No wallet connected</span>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              {linkWalletStatus.loading && (
                <span style={{ fontSize: '0.8rem', opacity: 0.7 }}>Linking...</span>
              )}
              {linkWalletStatus.success && (
                <span style={{ fontSize: '0.8rem', color: 'var(--color-success)' }}>✓ Linked</span>
              )}
              {linkWalletStatus.error && (
                <span style={{ fontSize: '0.8rem', color: 'var(--color-error)' }}>{linkWalletStatus.error}</span>
              )}
              {isConnected && !isWalletLinked && (
                <button
                  onClick={handleLinkWallet}
                  disabled={linkWalletStatus.loading}
                  style={{
                    background: 'var(--color-accent)',
                    color: 'var(--color-text)',
                    border: 'none',
                    padding: '0.4rem 0.8rem',
                    borderRadius: '8px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    fontSize: '0.8rem'
                  }}
                >
                  Link
                </button>
              )}
            </div>
          </div>
        )}

        {/* Recent Activity or Key Information */}
        {isUnlocked && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1.5rem',
            marginBottom: '3rem'
          }}>
            {/* Active Contracts Summary */}
            {deployedContracts.length > 0 && (
              <div className="dashboard-contracts-section" style={{
                background: 'var(--color-status-green-bg)',
                border: '1px solid var(--color-status-green-border)',
                borderRadius: '16px',
                padding: '1.5rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                  <Box size={20} color="var(--color-success)" />
                  <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Active Contracts</h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {deployedContracts.slice(0, 3).map(contract => (
                    <div key={contract._id}
                      onClick={() => setSelectedContract(contract)}
                      style={{
                        background: 'var(--color-surface)',
                        padding: '0.75rem',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        transition: 'background 0.2s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-surface-strong)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'var(--color-surface)'}
                    >
                      <div style={{ fontFamily: 'monospace', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                        {contract.contractAddress.slice(0, 10)}...{contract.contractAddress.slice(-8)}
                      </div>
                      <div style={{ fontSize: '0.8rem', opacity: 0.7 }}>
                        {contract.network} • Click to manage
                      </div>
                    </div>
                  ))}
                  {deployedContracts.length > 3 && (
                    <div style={{ fontSize: '0.8rem', opacity: 0.6, textAlign: 'center' }}>
                      +{deployedContracts.length - 3} more contracts
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Draft Plans Summary */}
            {vaults.length > 0 && (
              <div className="dashboard-drafts-section" style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-surface-strong)',
                borderRadius: '16px',
                padding: '1.5rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                  <FolderOpen size={20} color="var(--color-accent)" />
                  <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Draft Plans</h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {vaults.slice(0, 3).map(vault => (
                    <div key={vault.id}
                      onClick={() => openPlan(vault.id)}
                      style={{
                        background: 'var(--color-surface)',
                        padding: '0.75rem',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        transition: 'background 0.2s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-surface-strong)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'var(--color-surface)'}
                    >
                      <div style={{ fontWeight: '500', marginBottom: '0.25rem' }}>
                        {vault.name}
                      </div>
                      <div style={{ fontSize: '0.8rem', opacity: 0.7 }}>
                        {formatDate(vault.lastUpdated)} • Click to continue
                      </div>
                    </div>
                  ))}
                  {vaults.length > 3 && (
                    <button
                      onClick={() => navigateToSection('drafts')}
                      style={{
                        fontSize: '0.8rem',
                        opacity: 0.8,
                        textAlign: 'center',
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-chart-blue)',
                        cursor: 'pointer',
                        padding: '0.5rem',
                        width: '100%',
                        transition: 'opacity 0.2s',
                        textDecoration: 'underline',
                        fontWeight: '500'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                      onMouseLeave={(e) => e.currentTarget.style.opacity = '0.8'}
                    >
                      +{vaults.length - 3} more drafts →
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Setup / Unlock Alert */}
        {(!isUnlocked || !profile?.firstName) && (
          <div style={{
            background: hasPin 
              ? (theme === 'dark' ? 'rgba(207, 181, 59, 0.1)' : 'rgba(154, 124, 21, 0.1)')
              : (theme === 'dark' ? 'rgba(76, 175, 80, 0.1)' : 'rgba(52, 199, 89, 0.1)'),
            border: hasPin 
              ? `1px solid ${theme === 'dark' ? 'rgba(207, 181, 59, 0.3)' : 'rgba(154, 124, 21, 0.3)'}`
              : `1px solid ${theme === 'dark' ? 'rgba(76, 175, 80, 0.3)' : 'rgba(52, 199, 89, 0.3)'}`,
            padding: '1.5rem',
            borderRadius: '16px',
            marginBottom: '3rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{
                background: hasPin 
                  ? (theme === 'dark' ? 'rgba(207, 181, 59, 0.2)' : 'rgba(154, 124, 21, 0.2)')
                  : (theme === 'dark' ? 'rgba(76, 175, 80, 0.2)' : 'rgba(52, 199, 89, 0.2)'),
                padding: '1rem',
                borderRadius: '50%'
              }}>
                {hasPin ? <Lock size={24} color="var(--color-accent)" /> : <Shield size={24} color="var(--color-success)" />}
              </div>
              <div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '0.25rem' }}>
                  {!profile?.firstName && isUnlocked
                    ? 'Complete Your Profile'
                    : (hasPin ? 'Vault Locked' : 'Complete Security Setup')}
                </h3>
                <p style={{ opacity: 0.8, fontSize: '0.95rem' }}>
                  {!profile?.firstName && isUnlocked
                    ? 'Please complete your profile information to continue.'
                    : (hasPin
                      ? 'Enter your 4-digit PIN to decrypt your estate data.'
                      : 'Set a 4-digit PIN. This will encrypt your data and secure your lifeline notifications.')}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                if (!profile?.firstName && isUnlocked) {
                  setShowProfileModal(true);
                } else if (!isUnlocked && !VaultService.isVaultUnlocked()) {
                  setShowUnlockModal(true);
                }
              }}
              className="btn-primary"
              style={{
                background: (!profile?.firstName && isUnlocked) ? 'var(--color-accent)' : (hasPin ? 'var(--color-accent)' : 'var(--color-success)'),
                color: '#000000',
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
              {!profile?.firstName && isUnlocked
                ? <><User size={18} /> Complete Profile</>
                : (hasPin ? <><Key size={18} /> Unlock Vault</> : <><CheckCircle size={18} /> Setup Vault</>)}
            </button>
          </div>
        )}
      </div>

      {/* Section Content - rendered when not on overview */}
      {currentSection !== 'overview' && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'var(--color-bg)',
          zIndex: 1000,
          overflow: 'auto'
        }}>
          <Suspense fallback={
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              height: '100vh',
              background: 'var(--color-bg)'
            }}>
              <div style={{ textAlign: 'center', color: 'var(--color-text)' }}>
                <div className="loading-spinner" />
                <p style={{ marginTop: '1rem', opacity: 0.7 }}>Loading {currentSection}...</p>
              </div>
            </div>
          }>
            {currentSection === 'drafts' && (
              <SectionErrorBoundary 
                sectionName="My Drafts" 
                onBackToDashboard={backToDashboard}
                onError={(error, errorInfo, sectionName) => handleError(error, { 
                  context: { action: 'sectionCrash', section: sectionName },
                  silent: false 
                })}
              >
                <Drafts onBackToDashboard={backToDashboard} />
              </SectionErrorBoundary>
            )}
            {currentSection === 'memoir' && (
              <SectionErrorBoundary 
                sectionName="Memoir" 
                onBackToDashboard={backToDashboard}
                onError={(error, errorInfo, sectionName) => handleError(error, { 
                  context: { action: 'sectionCrash', section: sectionName },
                  silent: false 
                })}
              >
                <Memoir onBackToDashboard={backToDashboard} />
              </SectionErrorBoundary>
            )}
            {currentSection === 'builder' && (
              <SectionErrorBoundary 
                sectionName="Contract Builder" 
                onBackToDashboard={backToDashboard}
                onError={(error, errorInfo, sectionName) => handleError(error, { 
                  context: { action: 'sectionCrash', section: sectionName },
                  silent: false 
                })}
              >
                <ContractBuilder 
                  onBackToDashboard={backToDashboard}
                  fromDashboard={true}
                  isAuthenticated={true}
                  profile={profile}
                  user={VaultService.user}
                  pin={pin}
                />
              </SectionErrorBoundary>
            )}
            {currentSection === 'legal-documents' && (
              <SectionErrorBoundary 
                sectionName="Legal Documents" 
                onBackToDashboard={backToDashboard}
                onError={(error, errorInfo, sectionName) => handleError(error, { 
                  context: { action: 'sectionCrash', section: sectionName },
                  silent: false 
                })}
              >
                <LegalDocuments onBackToDashboard={backToDashboard} />
              </SectionErrorBoundary>
            )}
            {currentSection === 'founder' && (
              <SectionErrorBoundary 
                sectionName="Founder Planning" 
                onBackToDashboard={backToDashboard}
                onError={(error, errorInfo, sectionName) => handleError(error, { 
                  context: { action: 'sectionCrash', section: sectionName },
                  silent: false 
                })}
              >
                <FounderBuilder onBackToDashboard={backToDashboard} />
              </SectionErrorBoundary>
            )}
            {currentSection === 'filings' && (
              <SectionErrorBoundary 
                sectionName="Government Filings" 
                onBackToDashboard={backToDashboard}
                onError={(error, errorInfo, sectionName) => handleError(error, { 
                  context: { action: 'sectionCrash', section: sectionName },
                  silent: false 
                })}
              >
                <FilingDashboard onBackToDashboard={backToDashboard} />
              </SectionErrorBoundary>
            )}
            {currentSection === 'recovery' && (
              <SectionErrorBoundary 
                sectionName="Recovery" 
                onBackToDashboard={backToDashboard}
                onError={(error, errorInfo, sectionName) => handleError(error, { 
                  context: { action: 'sectionCrash', section: sectionName },
                  silent: false 
                })}
              >
                <Recovery onBackToDashboard={backToDashboard} />
              </SectionErrorBoundary>
            )}
            {currentSection === 'actuarial' && (
              <SectionErrorBoundary 
                sectionName="Actuarial Analysis" 
                onBackToDashboard={backToDashboard}
                onError={(error, errorInfo, sectionName) => handleError(error, { 
                  context: { action: 'sectionCrash', section: sectionName },
                  silent: false 
                })}
              >
                <ActuarialPage onBackToDashboard={backToDashboard} />
              </SectionErrorBoundary>
            )}
            {currentSection === 'settings' && (
              <SectionErrorBoundary 
                sectionName="Settings" 
                onBackToDashboard={backToDashboard}
                onError={(error, errorInfo, sectionName) => handleError(error, { 
                  context: { action: 'sectionCrash', section: sectionName },
                  silent: false 
                })}
              >
                <AuditLogs />
              </SectionErrorBoundary>
            )}
          </Suspense>
        </div>
      )}

      {/* Unlock Modal */}
      {showUnlockModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'var(--color-shadow-strong)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100
        }} onClick={(e) => {
          if (e.target === e.currentTarget) setShowUnlockModal(false);
        }}>
          <div style={{
            textAlign: 'center',
            padding: '3rem',
            background: 'var(--color-bg-secondary)',
            borderRadius: '24px',
            border: '1px solid var(--color-border)',
            maxWidth: '450px',
            width: '90%',
            boxShadow: theme === 'dark' ? '0 20px 50px rgba(0,0,0,0.5)' : '0 20px 50px rgba(0,0,0,0.15)'
          }}>
            <div style={{ 
              margin: '0 auto 1.5rem', 
              background: theme === 'dark' ? 'rgba(207, 181, 59, 0.1)' : 'rgba(154, 124, 21, 0.1)', 
              width: 'fit-content', 
              padding: '1.5rem', 
              borderRadius: '50%' 
            }}>
              <Lock size={32} color="var(--color-accent)" />
            </div>
            <h2 style={{ fontSize: '1.8rem', marginBottom: '1rem' }}>
              {hasPin ? 'Unlock Vault' : 'Create Your Vault'}
            </h2>
            <p style={{ opacity: 0.7, marginBottom: '2rem', lineHeight: '1.6' }}>
              {hasPin
                ? 'Enter your 4-digit PIN to decrypt your estate data.'
                : 'Set a 4-digit PIN. This will encrypt your data and secure your lifeline notifications.'}
            </p>

            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ position: 'relative', width: '100%', maxWidth: '380px', margin: '0 auto' }}>
                <input
                  type={showPin ? 'text' : 'password'}
                  value={pin}
                  onChange={handlePinChange}
                  onKeyDown={handleKeyDown}
                  placeholder="● ● ● ●"
                  maxLength="4"
                  style={{
                    width: '100%',
                    padding: '1.5rem 4rem 1.5rem 2rem',
                    fontSize: '2rem',
                    textAlign: 'center',
                    background: 'var(--color-surface)',
                    border: '2px solid var(--color-border-strong)',
                    borderRadius: '16px',
                    color: 'var(--color-text)',
                    letterSpacing: '1.5rem',
                    outline: 'none',
                    boxSizing: 'border-box',
                    fontFamily: 'monospace'
                  }}
                  autoFocus
                />
                <button
                  onClick={() => setShowPin(!showPin)}
                  style={{
                    position: 'absolute',
                    right: '1.2rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--color-text-subtle)',
                    cursor: 'pointer',
                    padding: '0.5rem'
                  }}
                >
                  {showPin ? <EyeOff size={22} /> : <Eye size={22} />}
                </button>
              </div>
              <p style={{ textAlign: 'center', marginTop: '0.75rem', fontSize: '0.85rem', opacity: 0.5 }}>
                Enter 4 digits
              </p>
              {error && <p style={{ color: 'var(--color-error)', marginTop: '0.5rem', fontSize: '0.9rem', textAlign: 'center' }}>{error}</p>}
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button onClick={() => setShowUnlockModal(false)} style={{
                background: 'transparent', border: '1px solid var(--color-border-strong)', color: 'var(--color-text)',
                padding: '0.75rem 1.5rem', borderRadius: '25px', cursor: 'pointer'
              }}>Cancel</button>

              <button onClick={handleUnlock} disabled={isLoading || pin.length !== 4} style={{
                background: 'var(--color-accent)', color: 'black', border: 'none',
                padding: '0.75rem 2rem', borderRadius: '25px', fontWeight: 'bold',
                cursor: pin.length === 4 ? 'pointer' : 'not-allowed', opacity: isLoading ? 0.7 : 1
              }}>
                {isLoading ? 'Processing...' : (hasPin ? 'Unlock' : 'Create Vault')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Plan Modal */}
      {showCreateModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'var(--color-shadow-strong)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100
        }} onClick={(e) => {
          if (e.target === e.currentTarget) setShowCreateModal(false);
        }}>
          <div style={{
            textAlign: 'center',
            padding: '3rem',
            background: 'linear-gradient(180deg, var(--color-bg) 0%, var(--color-bg-secondary) 100%)',
            borderRadius: '24px',
            border: '1px solid var(--color-border)',
            maxWidth: '450px',
            width: '90%',
            boxShadow: theme === 'dark' ? '0 20px 50px rgba(0,0,0,0.5)' : '0 20px 50px rgba(0,0,0,0.15)'
          }}>
            <div style={{ 
              background: theme === 'dark' ? 'rgba(207, 181, 59, 0.1)' : 'rgba(154, 124, 21, 0.1)', 
              width: 'fit-content', 
              padding: '1.5rem', 
              borderRadius: '50%',
              margin: '0 auto 1.5rem'
            }}>
              <Plus size={32} color="var(--color-accent)" />
            </div>
            <h2 style={{ fontSize: '1.8rem', marginBottom: '1rem' }}>Create New Plan</h2>
            <p style={{ opacity: 0.7, marginBottom: '2rem' }}>Give your new inheritance plan a name.</p>

            <input
              type="text"
              value={newPlanName}
              onChange={(e) => setNewPlanName(e.target.value)}
              placeholder="e.g. Family Trust, Crypto Assets..."
              style={{
                width: '100%', padding: '1.2rem', fontSize: '1rem',
                background: 'var(--color-surface)', border: '2px solid var(--color-border)',
                borderRadius: '12px', color: 'var(--color-text)', marginBottom: '2rem', outline: 'none',
                boxSizing: 'border-box'
              }}
              autoFocus
            />
            {error && <p style={{ color: 'var(--color-error)', marginBottom: '1rem', fontSize: '0.9rem' }}>{error}</p>}

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button onClick={() => setShowCreateModal(false)} style={{
                background: 'transparent', border: '1px solid var(--color-border-strong)', color: 'var(--color-text)',
                padding: '0.75rem 1.5rem', borderRadius: '25px', cursor: 'pointer'
              }}>Cancel</button>

              <button onClick={handleCreatePlan} disabled={isLoading || !newPlanName.trim()} style={{
                background: 'var(--color-accent)', color: 'black', border: 'none',
                padding: '0.75rem 2rem', borderRadius: '25px', fontWeight: 'bold',
                cursor: newPlanName.trim() ? 'pointer' : 'not-allowed', opacity: isLoading ? 0.7 : 1
              }}>
                {isLoading ? 'Creating...' : 'Create Plan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        pin={pin}
        initialProfile={profile}
        onSave={handleProfileSave}
      />

      {/* Contract Interaction Modal */}
      {selectedContract && (
        <DeployedContractView
          contract={selectedContract}
          onClose={() => setSelectedContract(null)}
        />
      )}

      {/* Consent Modal for Alpha Terms */}
      <ConsentModal
        isOpen={showConsentModal}
        onClose={() => setShowConsentModal(false)}
        onAccept={() => {
          setShowConsentModal(false);
          // Reload to ensure all features are available
          window.location.reload();
        }}
        userEmail={userEmail}
      />

      {/* Tutorial Modal */}
      <TutorialModal 
        isOpen={showTutorialModal}
        onClose={() => setShowTutorialModal(false)}
      />

      {/* Dashboard Onboarding Tour */}
      <TourErrorBoundary>
        <DashboardTour 
          isUnlocked={isUnlocked} 
          hasProfile={!!profile?.firstName} 
        />
      </TourErrorBoundary>

    </div>
  );
}

export default Dashboard;
