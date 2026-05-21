import React, { useState, Suspense, useEffect, lazy, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useSearchParams, Navigate, useLocation } from 'react-router-dom';
import { TelegramProvider } from './providers/TelegramProvider';
import { HeirLogtoProvider } from './providers/LogtoProvider';
import { ThemeProvider } from './hooks/useTheme.jsx';
import './styles/themes.css';

// Lazy load all pages for optimal initial bundle size
const Home = lazy(() => import('./pages/Home'));
const LandingTest2 = lazy(() => import('./pages/LandingTest2'));
const Dashboard = lazy(() => import('./pages/Dashboard'));

// Lazy load secondary pages
const JurisdictionSelector = lazy(() => import('./pages/JurisdictionSelector'));
const LegalBridgeGuide = lazy(() => import('./pages/resources/LegalBridgeGuide'));
const SwarmOnboardingGuide = lazy(() => import('./pages/resources/SwarmOnboardingGuide'));
const SecurityBestPractices = lazy(() => import('./pages/resources/SecurityBestPractices'));
const VerifyLogin = lazy(() => import('./pages/VerifyLogin'));
const AuthCallback = lazy(() => import('./pages/AuthCallback'));
const LogtoTest = lazy(() => import('./pages/LogtoTest'));
const GovLogin = lazy(() => import('./pages/GovLogin'));
const GovDashboard = lazy(() => import('./pages/GovDashboard'));
const ElysiumExperience = lazy(() => import('./components/elysium/ElysiumExperience'));
const DataRoom = lazy(() => import('./pages/DataRoom'));
const Product = lazy(() => import('./pages/Product'));
const Pricing = lazy(() => import('./pages/Pricing'));
const Whitepaper = lazy(() => import('./pages/Whitepaper'));
const BeneficiaryDashboard = lazy(() => import('./pages/BeneficiaryDashboard'));
const Claim = lazy(() => import('./pages/Claim')); // Email beneficiary claim portal
const LandingPage = lazy(() => import('./pages/LandingPage'));
const ComparisonPage = lazy(() => import('./pages/ComparisonPage'));
const Privacy = lazy(() => import('./pages/Privacy'));
const LegalDocuments = lazy(() => import('./pages/LegalDocuments'));
const DocumentBuilder = lazy(() => import('./pages/DocumentBuilder'));
const FounderBuilder = lazy(() => import('./pages/FounderBuilder'));
const FounderEmbed = lazy(() => import('./pages/FounderEmbed'));
const FounderResults = lazy(() => import('./pages/FounderResults'));
const FilingDashboard = lazy(() => import('./pages/FilingDashboard'));
const NewFiling = lazy(() => import('./pages/NewFiling'));
const Memoir = lazy(() => import('./pages/Memoir'));
const ComputeSavings = lazy(() => import('./pages/ComputeSavings'));
const MemoirBook = lazy(() => import('./pages/MemoirBook'));
const MemoirBookSuccess = lazy(() => import('./pages/MemoirBookSuccess'));
const MemoirBookStatus = lazy(() => import('./pages/MemoirBookStatus'));
const FamilyPortal = lazy(() => import('./pages/FamilyPortal'));
const EarlyAccessLanding = lazy(() => import('./pages/EarlyAccessLanding'));
const EarlyAccessVIP = lazy(() => import('./pages/EarlyAccessVIP'));
const VIPLanding = lazy(() => import('./pages/VIPLanding'));
const GetStarted = lazy(() => import('./pages/GetStarted'));
const EarlyAdmin = lazy(() => import('./pages/EarlyAdmin'));
const ReferralDashboard = lazy(() => import('./pages/ReferralDashboard'));
const Drafts = lazy(() => import('./pages/Drafts'));
// Lazy load social pages
const SocialHub = lazy(() => import('./pages/social/SocialHub'));
const ProfileSetup = lazy(() => import('./pages/social/ProfileSetup'));
const Profile = lazy(() => import('./pages/social/Profile'));
const Connections = lazy(() => import('./pages/social/Connections'));
const Messages = lazy(() => import('./pages/social/Messages'));
const Forums = lazy(() => import('./pages/social/Forums'));
const Advisors = lazy(() => import('./pages/social/Advisors'));
const AdvisorMatch = lazy(() => import('./pages/social/AdvisorMatch'));
const AdvisorApply = lazy(() => import('./pages/social/AdvisorApply'));
const AdvisorDashboard = lazy(() => import('./pages/social/AdvisorDashboard'));
const AdvisorClients = lazy(() => import('./pages/social/AdvisorClients'));
const Discover = lazy(() => import('./pages/social/Discover'));
const ActuarialPage = lazy(() => import('./pages/ActuarialPage'));
const ExtensionCallback = lazy(() => import('./pages/ExtensionCallback'));
const Videos = lazy(() => import('./pages/Videos'));
const ApplePayTest = lazy(() => import('./pages/ApplePayTest'));
const News = lazy(() => import('./pages/News'));
const Security = lazy(() => import('./pages/Security'));
const Swarm = lazy(() => import('./pages/Swarm'));
const SwarmBuilder = lazy(() => import('./pages/SwarmBuilder'));
const Benchmarks = lazy(() => import('./pages/Benchmarks'));
const MorbiOnePager = lazy(() => import('./pages/MorbiOnePager'));
const StatusH200 = lazy(() => import('./pages/StatusH200'));
const MorbiChat = lazy(() => import('./pages/MorbiChat'));
const MorbiLayout = lazy(() => import('./components/morbi/MorbiLayout'));
const MorbiUsage = lazy(() => import('./pages/morbi/MorbiUsage'));
const MorbiBilling = lazy(() => import('./pages/morbi/MorbiBilling'));
const SquadJoinPage = lazy(() => import('./pages/SquadJoinPage'));
const BaseVaultsV1 = lazy(() => import('./pages/BaseVaultsV1'));
const StripeRedirect = lazy(() => import('./pages/StripeRedirect'));
// Lazy load recovery pages
const Recovery = lazy(() => import('./pages/Recovery'));
const RecoveryOnboarding = lazy(() => import('./pages/RecoveryOnboarding'));
// Lazy load growth/DeFAI pages
const GrowthLanding = lazy(() => import('./pages/grow/index'));
const GrowthStaking = lazy(() => import('./pages/grow/Staking'));
const GrowthAgent = lazy(() => import('./pages/grow/Agent'));
const GrowthPortfolio = lazy(() => import('./pages/grow/Portfolio'));
const GrowthWorkspace = lazy(() => import('./pages/grow/Workspace'));
// Lazy load integrations and VIP pages
const IntegrationsMarketplace = lazy(() => import('./pages/integrations').then(m => ({ default: m.Marketplace })));
const IntegrationsSettings = lazy(() => import('./pages/integrations').then(m => ({ default: m.Settings })));
const IntegrationCallback = lazy(() => import('./pages/integrations').then(m => ({ default: m.Callback })));
const IntegrationsOverview = lazy(() => import('./pages/integrations').then(m => ({ default: m.Overview })));
const VipHome = lazy(() => import('./pages/vip').then(m => ({ default: m.VipHome })));
const VipTraining = lazy(() => import('./pages/vip').then(m => ({ default: m.VipTraining })));
const VipExam = lazy(() => import('./pages/vip').then(m => ({ default: m.VipExam })));
const VipTerms = lazy(() => import('./pages/vip').then(m => ({ default: m.VipTerms })));
const VipCopilot = lazy(() => import('./pages/vip').then(m => ({ default: m.VipCopilot })));
// Lazy load professional pages
const ProfessionalDashboard = lazy(() => import('./pages/professional/ProfessionalDashboard'));
const ProfessionalOnboarding = lazy(() => import('./pages/professional/ProfessionalOnboarding'));
import VipProtectedRoute from './components/vip/VipProtectedRoute';
import PWAInstallPrompt from './components/PWAInstallPrompt';
import ErrorBoundary from './components/ErrorBoundary';
import CookieConsent from './components/CookieConsent';
import GovProtectedRoute from './components/gov/GovProtectedRoute';
import AuthStatusBar from './components/AuthStatusBar';
import DrawerNavigation from './components/dashboard/DrawerNavigation';
import QuickChatWidget from './components/social/QuickChatWidget';
// Lazy load new feature dashboards
const IdentityDashboard = lazy(() => import('./components/identity/IdentityDashboard'));
const DAODashboard = lazy(() => import('./components/governance/DAODashboard'));
const CrossChainDashboard = lazy(() => import('./components/crosschain/CrossChainDashboard'));
const PredictionDashboard = lazy(() => import('./components/predictive/PredictionDashboard'));
const AutonomousDashboard = lazy(() => import('./components/autonomous/AutonomousDashboard'));
const ComplianceDashboard = lazy(() => import('./components/compliance/ComplianceDashboard'));
const AnalyticsDashboard = lazy(() => import('./components/analytics/AnalyticsDashboard'));
const StakingDashboard = lazy(() => import('./components/staking/StakingDashboard'));
// Lazy load developer portal
const DeveloperLanding = lazy(() => import('./pages/developers/index'));
const DeveloperLayout = lazy(() => import('./components/developers/DeveloperLayout'));
const DeveloperDashboard = lazy(() => import('./pages/developers/Dashboard'));
const DeveloperApiKeys = lazy(() => import('./pages/developers/ApiKeys'));
const DeveloperWebhooks = lazy(() => import('./pages/developers/Webhooks'));
const DeveloperUsage = lazy(() => import('./pages/developers/Usage'));
const DeveloperBilling = lazy(() => import('./pages/developers/Billing'));
const Docs = lazy(() => import('./pages/Docs'));
import './styles/ContractBuilder.css';
import './styles/developer-portal.css';
import { VaultService } from './services/vault';
import { API } from './config';
import ConsentModal from './components/ConsentModal';
import TutorialSystem from './components/tutorials/TutorialSystem';

// Loading component for lazy loaded routes
const LoadingFallback = () => (
  <div style={{
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    background: 'var(--color-bg)'
  }}>
    <div style={{ textAlign: 'center', color: 'var(--color-text)' }}>
      <div className="loading-spinner" />
      <p style={{ marginTop: '1rem', opacity: 0.7 }}>Loading...</p>
    </div>
  </div>
);

// Redirect /builder to /dashboard?section=builder while preserving location.state
// (e.g. formData, vaultId passed from JurisdictionSelector or Drafts)
function BuilderRedirect() {
  const location = useLocation();
  return <Navigate to="/dashboard?section=builder" state={location.state} replace />;
}

function ProtectedRoute({ children }) {
  const navigate = useNavigate();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [authIssue, setAuthIssue] = useState(null);

  const checkAuth = useCallback(async () => {
    setChecking(true);
    setAuthIssue(null);

    try {
      const user = await VaultService.checkSession({ throwOnTransientFailure: true });
      if (!user) {
        setIsAuthorized(false);
        // Only redirect if we're not already on the home page to avoid loops
        if (window.location.pathname !== '/') {
          navigate('/');
        }
        return;
      }

      setIsAuthorized(true);
    } catch (error) {
      console.error('Auth check failed:', error);
      setIsAuthorized(false);

      if (error?.code === 'AUTH_UNAVAILABLE' || error?.code === 'AUTH_RATE_LIMITED') {
        setAuthIssue(error);
        return;
      }

      if (window.location.pathname !== '/') {
        navigate('/');
      }
    } finally {
      setChecking(false);
    }
  }, [navigate]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  if (checking) return (
    <div style={{
      height: '100vh',
      background: 'var(--color-bg)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column'
    }}>
      <div style={{
        width: '50px',
        height: '50px',
        border: '3px solid var(--color-border)',
        borderTopColor: 'var(--color-accent)',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite'
      }}></div>
      <p style={{ color: 'var(--color-accent)', marginTop: '20px', fontSize: '1.2rem' }}>Loading...</p>
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
  if (authIssue) return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px'
    }}>
      <div style={{
        maxWidth: '480px',
        width: '100%',
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: '16px',
        padding: '24px',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.16)'
      }}>
        <h2 style={{ marginTop: 0, marginBottom: '12px', color: 'var(--color-text)' }}>
          We couldn&apos;t verify your session
        </h2>
        <p style={{ margin: 0, color: 'var(--color-text-muted)', lineHeight: 1.6 }}>
          {authIssue.code === 'AUTH_RATE_LIMITED'
            ? 'The session refresh endpoint was rate limited, so this protected page could not confirm your sign-in. Retry access once the auth service settles.'
            : 'The auth service is temporarily unavailable. Retry access in a moment without leaving this page.'}
        </p>
        <div style={{ display: 'flex', gap: '12px', marginTop: '20px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={checkAuth}
            style={{
              border: 'none',
              borderRadius: '10px',
              padding: '10px 16px',
              background: 'var(--color-accent)',
              color: '#000000',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Retry access
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            style={{
              border: '1px solid var(--color-border)',
              borderRadius: '10px',
              padding: '10px 16px',
              background: 'transparent',
              color: 'var(--color-text)',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Back to home
          </button>
        </div>
      </div>
    </div>
  );
  if (!isAuthorized) return null;

  return children;
}

function AppVerifyRedirect() {
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') || '';
  const token = searchParams.get('token') || '';
  const isMissingParams = !email || !token;
  const deepLink = `heir://verify?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`;

  useEffect(() => {
    if (!isMissingParams) {
      window.location.href = deepLink;
    }
  }, [deepLink, isMissingParams]);

  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      fontFamily: 'var(--font-sans)',
      padding: '24px',
      textAlign: 'center'
    }}>
      <h2 style={{ fontSize: '1.5rem', marginBottom: '0.75rem' }}>
        {isMissingParams ? 'Invalid Link' : 'Opening HEIR...'}
      </h2>
      <p style={{ opacity: 0.7, marginBottom: '1.5rem', maxWidth: '420px' }}>
        {isMissingParams
          ? 'This login link is missing required parameters. Please request a new link.'
          : 'If the app doesn\'t open automatically, tap the button below.'}
      </p>
      {!isMissingParams && (
        <a
          href={deepLink}
          style={{
            background: 'linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-strong) 100%)',
            color: '#000000',
            padding: '0.8rem 1.6rem',
            borderRadius: '10px',
            fontWeight: 600,
            textDecoration: 'none'
          }}
        >
          Open HEIR App
        </a>
      )}
      <div style={{ marginTop: '1.5rem' }}>
        <Link to="/" style={{ color: 'var(--color-accent)', textDecoration: 'none' }}>Back to Home</Link>
      </div>
    </div>
  );
}

function App() {
  const [profile, setProfile] = useState(null);
  const [vipStatus, setVipStatus] = useState(null);
  
  // Load user profile and VIP status
  useEffect(() => {
    const loadUserData = async () => {
      const user = VaultService.user;
      if (user) {
        setProfile(user.profile);
        
        // Check VIP eligibility
        try {
          const vipResponse = await fetch(`${API.VIP}/me`, {
            credentials: 'include'
          });
          if (vipResponse.ok) {
            const vipData = await vipResponse.json();
            setVipStatus(vipData);
          }
        } catch {
          // Silently fail - user may not be an advisor
        }
      }
    };
    
    loadUserData();
  }, []);

  // Production monitoring: only load when configured
  useEffect(() => {
    if (!import.meta.env.PROD) return;
    if (!import.meta.env.VITE_MONITORING_ENDPOINT || !import.meta.env.VITE_MONITORING_API_KEY) return;

    import('./services/monitoring')
      .then(({ default: monitoring }) => {
        monitoring?.initialize?.();
      })
      .catch(() => {
        // Monitoring must never block app startup
      });
  }, []);
  
  const handleLogout = async () => {
    try {
      await VaultService.logout();
      window.location.href = '/';
    } catch {
      // Navigate anyway since local state is cleared
    }
  };
  
  return (
    <ThemeProvider>
      <ErrorBoundary context={{ component: 'App' }}>
      <HeirLogtoProvider>
        <TelegramProvider>
          <TutorialSystem>
            <Router>

        {/* Global auth status bar - shows sign out when authenticated */}
        <AuthStatusBar />
        
        {/* Global navigation drawer - only show on non-dashboard pages when authenticated.
            Dashboard renders its own DrawerNavigation with full state management. */}
        {profile && !window.location.pathname.startsWith('/dashboard') && (
          <DrawerNavigation 
            onLogout={handleLogout}
            profile={profile}
            isUnlocked={false}
            vipStatus={vipStatus}
            onCreatePlan={() => {
              window.location.href = '/dashboard?create=true';
            }}
          />
        )}
        
        {/* Global chat widget - shows for logged-in users */}
        <QuickChatWidget />
        
        <Suspense fallback={<LoadingFallback />}>
          <Routes>
        <Route path="/" element={<LandingTest2 />} />
        <Route path="/home-old" element={<Home />} />
        <Route path="/docs" element={
          <ErrorBoundary context={{ page: 'Docs' }}>
            <Docs />
          </ErrorBoundary>
        } />
        <Route path="/app/verify" element={<AppVerifyRedirect />} />
        <Route path="/login/verify" element={<VerifyLogin />} />
        <Route path="/claim" element={<Claim />} /> {/* Email beneficiary verification */}
        {/* Logto Auth Callbacks (only active when Logto is enabled) */}
        <Route path="/callback" element={<AuthCallback />} />
        <Route path="/callback/social" element={<AuthCallback />} />
        {/* Logto Test Page */}
        <Route path="/logto-test" element={<LogtoTest />} />
        <Route path="/extension/callback" element={<ExtensionCallback />} />
        <Route path="/gov" element={<GovLogin />} />
        <Route path="/gov/dashboard" element={
          <GovProtectedRoute>
            <GovDashboard />
          </GovProtectedRoute>
        } />

        <Route path="/elysium" element={<ElysiumExperience />} />
        <Route path="/swarm" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'Swarm' }}>
              <Swarm />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/swarm/builder" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'SwarmBuilder' }}>
              <SwarmBuilder />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/swarm/builder/:id" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'SwarmBuilder' }}>
              <SwarmBuilder />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/swarm-builder" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'SwarmBuilder' }}>
              <SwarmBuilder />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/swarm-builder/:id" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'SwarmBuilder' }}>
              <SwarmBuilder />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/dataroom" element={<DataRoom />} />
        <Route path="/product" element={<Product />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/whitepaper" element={<Whitepaper />} />
        <Route path="/benchmarks" element={<Benchmarks />} />
        <Route path="/morbi-1.1.1" element={<MorbiOnePager />} />
        <Route path="/news" element={<News />} />
        <Route path="/security" element={<Security />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/policy" element={<Privacy />} />
        <Route path="/early" element={<EarlyAccessLanding />} />
        <Route path="/early-vip" element={<EarlyAccessVIP />} />
        <Route path="/vip" element={<VIPLanding />} />
        <Route path="/get-started" element={<GetStarted />} />
        <Route path="/early-admin" element={<EarlyAdmin />} />
        <Route path="/squad/join/:inviteCode" element={<SquadJoinPage />} />
        <Route path="/inv/:identifier" element={<ReferralDashboard />} />
        <Route path="/vip-inv/:identifier" element={<ReferralDashboard />} />
        {/* Main dashboard route */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'Dashboard' }}>
              <Dashboard />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        {/* Redirect from old /estate route to /dashboard for backwards compatibility */}
        <Route path="/estate" element={<Navigate to="/dashboard" replace />} />
        {/* Redirect old separate routes to dashboard sections */}
        <Route path="/drafts" element={<Navigate to="/dashboard?section=drafts" replace />} />
        <Route path="/memoir" element={<Navigate to="/dashboard?section=memoir" replace />} />
        <Route path="/book" element={
          <ErrorBoundary context={{ page: 'MemoirBook' }}>
            <MemoirBook />
          </ErrorBoundary>
        } />
        <Route path="/book/success" element={
          <ErrorBoundary context={{ page: 'MemoirBookSuccess' }}>
            <MemoirBookSuccess />
          </ErrorBoundary>
        } />
        <Route path="/book/status/:orderId" element={
          <ErrorBoundary context={{ page: 'MemoirBookStatus' }}>
            <MemoirBookStatus />
          </ErrorBoundary>
        } />
        <Route path="/builder" element={<BuilderRedirect />} />
        <Route
          path="/compute-savings"
          element={
            <ProtectedRoute>
              <ErrorBoundary context={{ page: 'ComputeSavings' }}>
                <ComputeSavings />
              </ErrorBoundary>
            </ProtectedRoute>
          }
        />
        <Route path="/legal-documents" element={<Navigate to="/dashboard?section=legal-documents" replace />} />
        <Route path="/founder" element={<FounderBuilder />} />
        <Route path="/founder/builder" element={<Navigate to="/dashboard?section=founder" replace />} />
        <Route path="/founder/embed" element={<FounderEmbed />} />
        <Route path="/founder/results" element={<FounderResults />} />
        <Route path="/founder/view/:sessionId" element={<FounderResults />} />
        <Route path="/filings" element={<Navigate to="/dashboard?section=filings" replace />} />
        <Route path="/recovery" element={<Navigate to="/dashboard?section=recovery" replace />} />
        <Route path="/actuarial" element={<Navigate to="/dashboard?section=actuarial" replace />} />
        
        <Route path="/estate/new" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'JurisdictionSelector' }}>
              <JurisdictionSelector />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/base-vaults-v1" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'BaseVaultsV1' }}>
              <BaseVaultsV1 />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/myheir" element={
          <ErrorBoundary context={{ page: 'StripeRedirect' }}>
            <StripeRedirect />
          </ErrorBoundary>
        } />
        <Route path="/memoir/family" element={
          <ErrorBoundary context={{ page: 'FamilyPortal' }}>
            <FamilyPortal />
          </ErrorBoundary>
        } />
        <Route path="/resources/legal-bridge" element={
          <ProtectedRoute>
            <LegalBridgeGuide />
          </ProtectedRoute>
        } />
        <Route path="/resources/swarm-onboarding" element={
          <ProtectedRoute>
            <SwarmOnboardingGuide />
          </ProtectedRoute>
        } />
        <Route path="/resources/security" element={
          <ProtectedRoute>
            <SecurityBestPractices />
          </ProtectedRoute>
        } />
        {/* Legal Documents Sub-Routes (still separate for complex workflows) */}
        <Route path="/legal-documents/new" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'DocumentBuilder' }}>
              <DocumentBuilder />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/legal-documents/edit/:documentId" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'DocumentBuilder' }}>
              <DocumentBuilder />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        {/* Government Filings Sub-Routes */}
        <Route path="/filings/new" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'NewFiling' }}>
              <NewFiling />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/filings/edit/:filingId" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'NewFiling' }}>
              <NewFiling />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        {/* Asset Recovery Sub-Routes */}
        <Route path="/recovery/new" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'RecoveryOnboarding' }}>
              <RecoveryOnboarding />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/recovery/case/:caseId" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'Recovery' }}>
              <Recovery />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/legal-documents/view/:documentId" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'DocumentBuilder' }}>
              <DocumentBuilder />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/legal-documents/sign/:documentId" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'DocumentBuilder' }}>
              <DocumentBuilder />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/beneficiary/dashboard" element={
          <ErrorBoundary context={{ page: 'BeneficiaryDashboard' }}>
            <BeneficiaryDashboard />
          </ErrorBoundary>
        } />
        {/* Community / Social Routes */}
        <Route path="/community" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'SocialHub' }}>
              <SocialHub />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/community/setup" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'ProfileSetup' }}>
              <ProfileSetup />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/community/profile/:handle" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'Profile' }}>
              <Profile />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/community/connections" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'Connections' }}>
              <Connections />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/community/messages" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'Messages' }}>
              <Messages />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/community/messages/:userId" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'Messages' }}>
              <Messages />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/community/forums" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'Forums' }}>
              <Forums />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/community/forums/c/:categorySlug" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'Forums' }}>
              <Forums />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/community/forums/post/:postId" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'Forums' }}>
              <Forums />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/community/advisors" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'Advisors' }}>
              <Advisors />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/community/advisors/match" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'AdvisorMatch' }}>
              <AdvisorMatch />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/community/advisors/apply" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'AdvisorApply' }}>
              <AdvisorApply />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/community/advisors/dashboard" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'AdvisorDashboard' }}>
              <AdvisorDashboard />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/community/advisors/clients" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'AdvisorClients' }}>
              <AdvisorClients />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/community/advisors/:advisorId" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'Advisors' }}>
              <Advisors />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/community/discover" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'Discover' }}>
              <Discover />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        {/* Actuarial Analysis - now redirects to dashboard section */}
        {/* Integrations Marketplace */}
        <Route path="/integrations" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'IntegrationsOverview' }}>
              <IntegrationsOverview />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/integrations/marketplace" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'IntegrationsMarketplace' }}>
              <IntegrationsMarketplace />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/integrations/settings" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'IntegrationsSettings' }}>
              <IntegrationsSettings />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/integrations/settings/:provider" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'IntegrationsSettings' }}>
              <IntegrationsSettings />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/integrations/callback" element={
          <ErrorBoundary context={{ page: 'IntegrationCallback' }}>
            <IntegrationCallback />
          </ErrorBoundary>
        } />
        {/* Growth / DeFAI Platform Routes */}
        <Route path="/growth" element={<Navigate to="/grow" replace />} />
        <Route path="/grow" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'GrowthLanding' }}>
              <GrowthLanding />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/grow/staking" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'GrowthStaking' }}>
              <GrowthStaking />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/grow/agent" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'GrowthAgent' }}>
              <GrowthAgent />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/grow/agent/setup" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'GrowthAgent' }}>
              <GrowthAgent />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/grow/portfolio" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'GrowthPortfolio' }}>
              <GrowthPortfolio />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/grow/workspace" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'GrowthWorkspace' }}>
              <GrowthWorkspace />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        {/* Advanced Feature Dashboard Routes */}
        <Route path="/identity" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'IdentityDashboard' }}>
              <IdentityDashboard />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/governance" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'DAODashboard' }}>
              <DAODashboard />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/crosschain" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'CrossChainDashboard' }}>
              <CrossChainDashboard />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/predictive" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'PredictionDashboard' }}>
              <PredictionDashboard />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/autonomous" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'AutonomousDashboard' }}>
              <AutonomousDashboard />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/compliance" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'ComplianceDashboard' }}>
              <ComplianceDashboard />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/analytics" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'AnalyticsDashboard' }}>
              <AnalyticsDashboard />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        <Route path="/grow/staking-dashboard" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'StakingDashboard' }}>
              <StakingDashboard />
            </ErrorBoundary>
          </ProtectedRoute>
        } />
        {/* VIP Professional Routes */}
        <Route path="/vip" element={
          <VipProtectedRoute>
            <ErrorBoundary context={{ page: 'VipHome' }}>
              <VipHome />
            </ErrorBoundary>
          </VipProtectedRoute>
        } />
        <Route path="/vip/training" element={
          <VipProtectedRoute>
            <ErrorBoundary context={{ page: 'VipTraining' }}>
              <VipTraining />
            </ErrorBoundary>
          </VipProtectedRoute>
        } />
        <Route path="/vip/exam" element={
          <VipProtectedRoute>
            <ErrorBoundary context={{ page: 'VipExam' }}>
              <VipExam />
            </ErrorBoundary>
          </VipProtectedRoute>
        } />
        <Route path="/vip/terms" element={
          <VipProtectedRoute>
            <ErrorBoundary context={{ page: 'VipTerms' }}>
              <VipTerms />
            </ErrorBoundary>
          </VipProtectedRoute>
        } />
        <Route path="/vip/copilot" element={
          <VipProtectedRoute requireActive={true}>
            <ErrorBoundary context={{ page: 'VipCopilot' }}>
              <VipCopilot />
            </ErrorBoundary>
          </VipProtectedRoute>
        } />
        {/* Professional Portal Routes */}
        <Route path="/professional" element={
          <VipProtectedRoute>
            <ErrorBoundary context={{ page: 'ProfessionalDashboard' }}>
              <ProfessionalDashboard />
            </ErrorBoundary>
          </VipProtectedRoute>
        } />
        <Route path="/professional/dashboard" element={
          <VipProtectedRoute>
            <ErrorBoundary context={{ page: 'ProfessionalDashboard' }}>
              <ProfessionalDashboard />
            </ErrorBoundary>
          </VipProtectedRoute>
        } />
        <Route path="/professional/onboarding" element={
          <ErrorBoundary context={{ page: 'ProfessionalOnboarding' }}>
            <ProfessionalOnboarding />
          </ErrorBoundary>
        } />
        {/* Developer Portal */}
        <Route path="/developers" element={
          <ErrorBoundary context={{ page: 'DeveloperLanding' }}>
            <DeveloperLanding />
          </ErrorBoundary>
        } />
        <Route path="/developers/*" element={
          <ProtectedRoute>
            <ErrorBoundary context={{ page: 'DeveloperPortal' }}>
              <DeveloperLayout />
            </ErrorBoundary>
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={<DeveloperDashboard />} />
          <Route path="keys" element={<DeveloperApiKeys />} />
          <Route path="webhooks" element={<DeveloperWebhooks />} />
          <Route path="usage" element={<DeveloperUsage />} />
          <Route path="billing" element={<DeveloperBilling />} />
        </Route>
        {/* Competitor Comparison Pages */}
        <Route path="/heir-vs-trust-and-will" element={<ComparisonPage />} />
        <Route path="/heir-vs-legalzoom" element={<ComparisonPage />} />
        <Route path="/heir-vs-quicken-willmaker" element={<ComparisonPage />} />
        <Route path="/heir-vs-fabric" element={<ComparisonPage />} />
        <Route path="/heir-vs-aftertrust" element={<ComparisonPage />} />
        {/* Videos Page */}
        <Route path="/videos" element={<Videos />} />
        {/* Landing Test Pages */}
        <Route path="/landing-test-2" element={<LandingTest2 />} />
        {/* Apple Pay Test Page */}
        <Route path="/applepay-test" element={<ApplePayTest />} />
        {/* Morbi H200 — must be before /:slug so these paths are not caught by LandingPage */}
        <Route path="/status-h200" element={<ProtectedRoute><StatusH200 /></ProtectedRoute>} />
        <Route path="/morbi" element={<ProtectedRoute><ErrorBoundary context={{ page: 'MorbiChat' }}><MorbiChat /></ErrorBoundary></ProtectedRoute>} />
        <Route path="/morbi/usage" element={<ProtectedRoute><ErrorBoundary context={{ page: 'MorbiUsage' }}><MorbiLayout><MorbiUsage /></MorbiLayout></ErrorBoundary></ProtectedRoute>} />
        <Route path="/morbi/billing" element={<ProtectedRoute><ErrorBoundary context={{ page: 'MorbiBilling' }}><MorbiLayout><MorbiBilling /></MorbiLayout></ErrorBoundary></ProtectedRoute>} />
        {/* Dynamic SEO Landing Pages (catch-all: keep last) */}
        <Route path="/:slug" element={<LandingPage />} />
          </Routes>
        </Suspense>
        <PWAInstallPrompt />
            </Router>
          </TutorialSystem>
          <CookieConsent />
        </TelegramProvider>
      </HeirLogtoProvider>
    </ErrorBoundary>
    </ThemeProvider>
  );
}

export { BuilderRedirect, ProtectedRoute, AppVerifyRedirect };
export default App;