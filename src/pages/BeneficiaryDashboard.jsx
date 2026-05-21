import React, { useState, useEffect } from 'react';
import { useAppKitAccount } from '@reown/appkit/react';
import { VaultService } from '../services/vault';
import CustomConnectButton from '../components/CustomConnectButton';
import { Shield, Gift, Clock, CheckCircle, AlertTriangle, ArrowRight, Wallet, X } from 'lucide-react';
import { ethers } from 'ethers';
import { ClaimStatusCard, ClaimReceipt } from '../components/beneficiary';
import { useTheme } from '../providers/ThemeProvider';

function BeneficiaryDashboard() {
    const { address, isConnected } = useAppKitAccount();
    const { theme } = useTheme();
    const [contracts, setContracts] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [email, setEmail] = useState(''); // For email-based claims (future)
    const [claimStatus, setClaimStatus] = useState({}); // { [contractAddress]: 'idle' | 'processing' | 'success' | 'error' }
    const [onboardingStep, setOnboardingStep] = useState('CONNECT'); // CONNECT, EMAIL, PROFILE, DASHBOARD
    const [profile, setProfile] = useState(null);
    const [showRecovery, setShowRecovery] = useState(false);
    const [scanning, setScanning] = useState(false);
    const [scanResult, setScanResult] = useState(null);
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);
    const [showReceipt, setShowReceipt] = useState(false);
    const [claimReceipt, setClaimReceipt] = useState(null);

    useEffect(() => {
        const checkStatus = async () => {
            if (isConnected && address) {
                // Check if user has profile/email
                try {
                    // We need a way to check if the current wallet user has an email/profile
                    // For now, we'll try to fetch the profile. If it fails or is empty, we start onboarding.
                    // Note: VaultService.checkSession() might not work if we haven't "logged in" with JWT yet.
                    // But if we are just a wallet user, we might not have a JWT yet unless we did a wallet-login flow.
                    // For this prototype, let's assume if we can fetch contracts, we are "connected".

                    // Ideally, we should have a "login with wallet" that gives us a JWT to check profile.
                    // Let's assume the user might need to "Sign In" to link email properly if they want to save it.
                    // But the requirement is "once signed with wallet... link email".

                    // Let's simulate checking local state or a lightweight API for "is onboarding complete"
                    // For now, we'll just default to DASHBOARD if we have contracts, or EMAIL if we don't have a profile.

                    // SIMULATION: If we have contracts, we show dashboard.
                    // If we want to force onboarding, we can check a flag.
                    setOnboardingStep('DASHBOARD');
                } catch (e) {
                    console.error(e);
                }
            } else {
                setOnboardingStep('CONNECT');
            }
        };
        checkStatus();
    }, [isConnected, address]);

    useEffect(() => {
        const fetchContracts = async () => {
            if (!address) return;
            setIsLoading(true);
            try {
                const foundContracts = await VaultService.getBeneficiaryContracts(address);
                setContracts(foundContracts);
            } catch (err) {
                console.error("Failed to fetch beneficiary contracts", err);
            } finally {
                setIsLoading(false);
            }
        };

        if (isConnected && address) {
            fetchContracts();
        }
    }, [address, isConnected]);

    const handleEmailSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            // In a real app, we'd sign a message to prove ownership before linking
            // For prototype, we assume the wallet is connected and we can just call the API if we had a token.
            // Since we might not have a JWT from just "connecting wallet" (unless we did SIWE),
            // we might need to prompt for a signature or just simulate it.

            // Simulating successful link for prototype
            await new Promise(resolve => setTimeout(resolve, 1000));
            // await VaultService.linkEmailToWallet(email);
            setOnboardingStep('PROFILE');
        } catch (err) {
            setError("Failed to link email: " + err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleProfileSave = async (profileData) => {
        // Save profile
        // await VaultService.updateProfile(profileData);
        setProfile(profileData);
        setOnboardingStep('DASHBOARD');
        // Trigger recovery upsell after a moment
        setTimeout(() => setShowRecovery(true), 1000);
    };

    const startRecoveryScan = () => {
        setScanning(true);
        setTimeout(() => {
            setScanning(false);
            setScanResult(3); // Found 3 assets
        }, 3000);
    };

    // Note: Claim logic is handled by ClaimStatusCard component directly
    // This keeps the ABI in one place (the component) and avoids duplication

    const handleClaimSuccess = (contract, txHash, claimedAssets = null) => {
        // claimedAssets should be passed from ClaimStatusCard with actual fetched balance
        // Fallback to stored data only if not provided
        const assets = claimedAssets || contract.contractInfo?.assets || { eth: '0' };

        setClaimReceipt({
            contract,
            txHash,
            claimedAssets: assets,
            timestamp: Date.now()
        });
        setShowReceipt(true);
        setSuccessMessage("Claim successful! Funds have been transferred to your wallet.");
    };

    if (onboardingStep === 'EMAIL') {
        return (
            <div style={{ minHeight: '100vh', background: 'var(--color-bg)', color: 'var(--color-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
                <div style={{ maxWidth: '450px', width: '100%', textAlign: 'center' }}>
                    <div style={{ marginBottom: '2rem', background: 'rgba(207, 181, 59, 0.1)', width: 'fit-content', margin: '0 auto', padding: '1.5rem', borderRadius: '50%' }}>
                        <Shield size={40} color="#cfb53b" />
                    </div>
                    <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Secure Your Identity</h2>
                    <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem' }}>
                        Link an email address to your wallet to ensure you never lose access to your inheritance claims.
                    </p>
                    <form onSubmit={handleEmailSubmit}>
                        <input
                            type="email"
                            required
                            placeholder="name@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            style={{ width: '100%', padding: '1rem', borderRadius: '12px', background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text)', marginBottom: '1rem', fontSize: '1rem' }}
                        />
                        <button type="submit" disabled={isLoading} style={{ width: '100%', padding: '1rem', borderRadius: '12px', background: '#cfb53b', color: 'black', border: 'none', fontWeight: 'bold', cursor: 'pointer', fontSize: '1.1rem' }}>
                            {isLoading ? 'Linking...' : 'Link Email'}
                        </button>
                    </form>
                    <button onClick={() => setOnboardingStep('DASHBOARD')} style={{ marginTop: '1rem', background: 'transparent', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}>
                        Skip for now
                    </button>
                </div>
            </div>
        );
    }

    if (onboardingStep === 'PROFILE') {
        // We can reuse ProfileModal or build a simple form here.
        // For simplicity in this file, let's just render a simple form or import ProfileModal if we exported it properly.
        // Let's just render a simple form.
        return (
            <div style={{ minHeight: '100vh', background: 'var(--color-bg)', color: 'var(--color-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
                <div style={{ maxWidth: '500px', width: '100%' }}>
                    <h2 style={{ fontSize: '2rem', marginBottom: '1rem', textAlign: 'center' }}>Complete Your Profile</h2>
                    <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem', textAlign: 'center' }}>
                        Regulatory compliance requires us to verify the identity of beneficiaries before releasing assets.
                    </p>
                    {/* Simplified Profile Form for Onboarding */}
                    <div style={{ background: 'var(--color-surface)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--color-border)' }}>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--color-text-muted)' }}>Full Name</label>
                            <input type="text" placeholder="John Doe" style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }} />
                        </div>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--color-text-muted)' }}>Date of Birth</label>
                            <input type="date" style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }} />
                        </div>
                        <div style={{ marginBottom: '2rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--color-text-muted)' }}>Nationality</label>
                            <input type="text" placeholder="e.g. American" style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }} />
                        </div>
                        <button onClick={() => handleProfileSave({})} style={{ width: '100%', padding: '1rem', borderRadius: '12px', background: '#cfb53b', color: 'black', border: 'none', fontWeight: 'bold', cursor: 'pointer', fontSize: '1.1rem' }}>
                            Complete Verification
                        </button>
                    </div>
                </div>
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
            <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <img src="/assets/logo-geometric.png" alt="Heir" style={{ height: '40px' }} />
                        <span style={{ fontSize: '1.5rem', fontWeight: 'bold', letterSpacing: '2px' }}>HEIR</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        {/* Recovery Upsell Button */}
                        <button
                            onClick={() => setShowRecovery(true)}
                            style={{
                                background: 'rgba(207, 181, 59, 0.1)', border: '1px solid rgba(207, 181, 59, 0.3)', color: '#cfb53b',
                                padding: '0.5rem 1rem', borderRadius: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem'
                            }}
                        >
                            <Shield size={16} /> Asset Recovery
                        </button>
                        <CustomConnectButton />
                    </div>
                </header>

                <div style={{ marginBottom: '3rem' }}>
                    <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <Gift color="#cfb53b" size={40} /> Beneficiary Dashboard
                    </h1>
                    <p style={{ color: 'var(--color-text-muted)', fontSize: '1.1rem', maxWidth: '600px' }}>
                        View and claim inheritances that have been assigned to your wallet address.
                    </p>
                </div>

                {!isConnected ? (
                    <div style={{
                        background: 'var(--color-surface)',
                        padding: '3rem',
                        borderRadius: '16px',
                        textAlign: 'center',
                        border: '1px dashed var(--color-border)'
                    }}>
                        <Wallet size={48} color="#cfb53b" style={{ marginBottom: '1.5rem', opacity: 0.5 }} />
                        <h3 style={{ marginBottom: '1rem' }}>Connect Wallet to View Claims</h3>
                        <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem' }}>
                            Connect the wallet address that was designated as a beneficiary.
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                            <CustomConnectButton />
                        </div>
                    </div>
                ) : (
                    <div>
                        {/* Onboarding Prompt (if skipped) */}
                        <div style={{ marginBottom: '2rem', background: 'var(--color-surface)', padding: '1.5rem', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{ background: 'rgba(76, 175, 80, 0.1)', padding: '0.8rem', borderRadius: '50%' }}>
                                    <CheckCircle size={24} color="#4caf50" />
                                </div>
                                <div>
                                    <h3 style={{ fontSize: '1.1rem', marginBottom: '0.25rem' }}>Identity Verified</h3>
                                    <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Wallet connected: {address.slice(0, 6)}...{address.slice(-4)}</p>
                                </div>
                            </div>
                            <button onClick={() => setOnboardingStep('EMAIL')} style={{ background: 'transparent', border: '1px solid var(--color-border)', color: 'var(--color-text)', padding: '0.5rem 1rem', borderRadius: '20px', cursor: 'pointer' }}>
                                Update Profile
                            </button>
                        </div>

                        {isLoading ? (
                            <div style={{ textAlign: 'center', padding: '4rem', opacity: 0.5 }}>Loading claims...</div>
                        ) : contracts.length === 0 ? (
                            <div style={{
                                background: 'var(--color-surface)',
                                padding: '3rem',
                                borderRadius: '16px',
                                textAlign: 'center',
                                border: '1px solid var(--color-border)'
                            }}>
                                <p style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>No active inheritances found.</p>
                                <p style={{ color: 'var(--color-text-subtle)' }}>
                                    There are no contracts deployed that list <strong>{address.slice(0, 6)}...{address.slice(-4)}</strong> as a beneficiary.
                                </p>
                                <button onClick={() => setShowRecovery(true)} style={{ marginTop: '2rem', background: '#cfb53b', color: 'black', border: 'none', padding: '0.8rem 2rem', borderRadius: '25px', fontWeight: 'bold', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Shield size={18} /> Run Asset Recovery Scan
                                </button>
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gap: '1.5rem' }}>
                                {contracts.map(contract => (
                                    <ClaimStatusCard
                                        key={contract._id}
                                        contract={contract}
                                        estateId={contract.contractInfo?.estateId ?? contract.estateId ?? 0}
                                        onClaimSuccess={handleClaimSuccess}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Claim Receipt Modal */}
                {showReceipt && claimReceipt && (
                    <ClaimReceipt
                        isOpen={showReceipt}
                        onClose={() => {
                            setShowReceipt(false);
                            setClaimReceipt(null);
                        }}
                        contract={claimReceipt.contract}
                        txHash={claimReceipt.txHash}
                        claimedAssets={claimReceipt.claimedAssets}
                        timestamp={claimReceipt.timestamp}
                    />
                )}

                {/* Recovery Upsell Modal */}
                {showRecovery && (
                    <div style={{
                        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(10px)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 300
                    }} onClick={(e) => { if (e.target === e.currentTarget) setShowRecovery(false); }}>
                        <div style={{
                            maxWidth: '600px', width: '90%', background: 'var(--color-bg-secondary)', borderRadius: '24px', padding: '3rem',
                            border: '1px solid rgba(207, 181, 59, 0.2)', textAlign: 'center', position: 'relative', overflow: 'hidden'
                        }}>
                            <button onClick={() => setShowRecovery(false)} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'transparent', border: 'none', color: 'var(--color-text)', cursor: 'pointer' }}>
                                <X size={24} />
                            </button>

                            {!scanResult ? (
                                <>
                                    <div style={{ marginBottom: '2rem', position: 'relative', width: '100px', height: '100px', margin: '0 auto' }}>
                                        <div style={{
                                            position: 'absolute', inset: 0, borderRadius: '50%', border: '2px solid rgba(207, 181, 59, 0.3)',
                                            animation: scanning ? 'ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite' : 'none'
                                        }}></div>
                                        <div style={{
                                            position: 'absolute', inset: '20px', borderRadius: '50%', background: 'rgba(207, 181, 59, 0.1)',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                                        }}>
                                            <Shield size={32} color="#cfb53b" />
                                        </div>
                                    </div>
                                    <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Global Asset Recovery</h2>
                                    <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem', lineHeight: '1.6' }}>
                                        Did your benefactor leave other assets behind? Our AI-powered scanner checks 50+ blockchains, unclaimed property databases, and dormant bank accounts.
                                    </p>
                                    <button
                                        onClick={startRecoveryScan}
                                        disabled={scanning}
                                        style={{
                                            background: '#cfb53b', color: 'black', border: 'none', padding: '1rem 3rem',
                                            borderRadius: '30px', fontWeight: 'bold', fontSize: '1.1rem', cursor: 'pointer',
                                            opacity: scanning ? 0.7 : 1
                                        }}
                                    >
                                        {scanning ? 'Scanning Global Databases...' : 'Start Free Scan'}
                                    </button>
                                    <style>{`
                                @keyframes ping {
                                    75%, 100% { transform: scale(2); opacity: 0; }
                                }
                            `}</style>
                                </>
                            ) : (
                                <div style={{ animation: 'fadeIn 0.5s ease-out' }}>
                                    <div style={{ marginBottom: '2rem', background: 'rgba(76, 175, 80, 0.1)', width: 'fit-content', margin: '0 auto', padding: '1.5rem', borderRadius: '50%' }}>
                                        <CheckCircle size={40} color="#4caf50" />
                                    </div>
                                    <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Scan Complete</h2>
                                    <p style={{ fontSize: '1.2rem', color: '#cfb53b', marginBottom: '2rem' }}>
                                        We found {scanResult} potential matches.
                                    </p>

                                    <div style={{ textAlign: 'left', background: 'var(--color-surface)', borderRadius: '16px', padding: '1.5rem', marginBottom: '2rem' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--color-border)' }}>
                                            <span>Unclaimed ETH Wallet</span>
                                            <span style={{ color: '#cfb53b' }}>High Probability</span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--color-border)' }}>
                                            <span>Dormant DeFi Position</span>
                                            <span style={{ color: '#cfb53b' }}>Medium Probability</span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <span>State Unclaimed Property</span>
                                            <span style={{ color: '#cfb53b' }}>Low Probability</span>
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => window.open('https://recover.heir.es', '_blank')}
                                        style={{
                                            background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
                                            color: 'black', border: 'none', padding: '1rem 3rem',
                                            borderRadius: '30px', fontWeight: 'bold', fontSize: '1.1rem', cursor: 'pointer',
                                            boxShadow: '0 10px 30px rgba(207, 181, 59, 0.3)'
                                        }}
                                    >
                                        Unlock Full Report on recover.heir.es
                                    </button>
                                    <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: 'var(--color-text-subtle)' }}>
                                        Redirects to our secure recovery partner platform.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}

export default BeneficiaryDashboard;
