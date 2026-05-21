import React, { useState, Suspense, useEffect, useRef, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { Environment, PerspectiveCamera, ScrollControls, Scroll } from '@react-three/drei';
import Scene from '../components/Scene';
import Globe from '../components/Globe';
import USAMap from '../components/USAMap';
import SwitzerlandMap from '../components/SwitzerlandMap';
import InfoSection from '../components/InfoSection';
import ContactSection from '../components/ContactSection';
import { motion, AnimatePresence } from 'framer-motion';
import '../styles/ContractBuilder.css';
import { VaultService } from '../services/vault';

// Module-level flag to prevent double-creation across component re-renders (React StrictMode)
let globalCreateInProgress = false;

const MODES = [
  'secular',
  'islamic',
  'jewish',
  'christian',
  'civil',
  'common',
  'hindu',
  'chinese',
  'japanese',
  'african',
  'indigenous'
];

function JurisdictionSelector() {
  const [mode, setMode] = useState('secular');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [jurisdiction, setJurisdiction] = useState(null); // 'usa', 'uk', etc.
  const [showGlobe, setShowGlobe] = useState(true);
  const [showUSAMap, setShowUSAMap] = useState(false); // New state for USA Map
  const [showSwitzerlandMap, setShowSwitzerlandMap] = useState(false); // New state for Swiss Map
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState(null); // Error state for vault creation failures
  const navigate = useNavigate();
  const location = useLocation();
  const createInProgressRef = useRef(false); // Prevent double-creation

  // Get state passed from Dashboard
  const { newPlanName, pin, returnTo } = location.state || {};

  useEffect(() => {
    // If user navigated here directly without creating a plan name, redirect to dashboard
    if (!newPlanName || !pin) {
      // Redirect to estate dashboard if no plan name or PIN
      navigate('/estate');
    }

    // Cleanup: reset global flag when component unmounts
    return () => {
      globalCreateInProgress = false;
    };
  }, [newPlanName, pin, navigate]);

  const handleJurisdictionSelect = (countryId) => {
    if (countryId === 'usa') {
      setShowUSAMap(true);
      setShowGlobe(false);
    } else if (countryId === 'switzerland') {
      setShowSwitzerlandMap(true);
      setShowGlobe(false);
    } else {
      setJurisdiction(countryId);
      setShowGlobe(false);
      setShowUSAMap(false);
      setShowSwitzerlandMap(false);
    }
  };

  const handleStateSelect = (stateName) => {
    // Normalize state name to ID format if needed, e.g., 'California' -> 'usa-california'
    const stateId = `usa-${stateName.toLowerCase().replace(/\s+/g, '-')}`;
    setJurisdiction(stateId);
    setShowUSAMap(false);
  };

  const handleCantonSelect = (cantonName) => {
    // Normalize canton name to ID format if needed, e.g., 'Zurich' -> 'switzerland-zurich'
    const rawCantonName = (cantonName || '').trim();
    // Highcharts canton names are not always stable/ASCII; map known cases to our file slugs
    const CANTON_SLUG_OVERRIDES = {
      // Highcharts currently reports Geneva as "Genčve" (encoding issue); our content is stored as "geneva"
      'Genčve': 'geneva',
      'Genève': 'geneva',
      'Geneve': 'geneva',
      'Geneva': 'geneva',
    };

    const cantonSlug = CANTON_SLUG_OVERRIDES[rawCantonName] || rawCantonName
      .toLowerCase()
      .normalize('NFD') // split accents (e.g., Zürich -> Zürich)
      .replace(/[\u0300-\u036f]/g, '') // remove accent marks
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9\s-]/g, '') // drop punctuation/special chars
      .trim()
      .replace(/\s+/g, '-');
    const cantonId = `switzerland-${cantonSlug}`;
    setJurisdiction(cantonId);
    setShowSwitzerlandMap(false);
  };

  const getModeContent = (currentMode) => {
    switch (currentMode) {
      case 'secular':
        return { title: 'Secure Your Legacy', desc: 'No Code Solution for Inheritance' };
      case 'islamic':
        return { title: 'Sharia Compliant', desc: 'Automated Fara\'id distribution.' };
      case 'jewish':
        return { title: 'Halachic Will', desc: 'Preserve your legacy with Halachic wills.' };
      case 'civil':
        return { title: 'Civil Law', desc: 'Automated enforcement of Forced Heirship.' };
      case 'common':
        return { title: 'Common Law', desc: 'Full Testamentary Freedom.' };
      case 'hindu':
        return { title: 'Hindu Succession', desc: 'Compliant with the Hindu Succession Act.' };
      case 'chinese':
        return { title: 'Chinese Succession', desc: 'Harmonizing law with tradition.' };
      case 'japanese':
        return { title: 'Japanese Succession', desc: 'Respecting the Ie lineage.' };
      case 'african':
        return { title: 'African Customary', desc: 'Reflecting Ubuntu principles.' };
      case 'indigenous':
        return { title: 'Indigenous Stewardship', desc: 'Prioritizing custodianship.' };
      case 'christian':
        return { title: 'Christian Stewardship', desc: 'Biblical principles of inheritance.' };
      default:
        return { title: '', desc: '' };
    }
  };

  const handleCreateContract = useCallback(async () => {
    // Triple guard: local ref, global flag, and state
    // This prevents double-creation from React StrictMode, double-clicks, and rapid re-renders
    if (isCreating || createInProgressRef.current || globalCreateInProgress) {
      console.log('Create blocked - already in progress');
      return;
    }

    // Validate required data
    if (!newPlanName || !pin) {
      setError("Missing plan information. Please return to My Estate and create a new plan.");
      setTimeout(() => navigate('/estate'), 3000);
      return;
    }

    if (!jurisdiction) {
      setError("Please select a jurisdiction first.");
      return;
    }

    // Set all guards immediately to prevent any race conditions
    createInProgressRef.current = true;
    globalCreateInProgress = true;
    setIsCreating(true);
    setError('');

    try {
      const initialVaultData = {
        contracts: [],
        beneficiaries: [],
        jurisdiction: jurisdiction,
        inheritanceTemplate: { type: mode },
        blockchain: 'evm', // Default blockchain
        evmChain: 'ethereum' // Default chain
      };

      console.log('Creating vault:', newPlanName);
      const result = await VaultService.createVault(initialVaultData, pin, newPlanName);
      console.log('Vault created:', result.id);

      // Navigate to builder with the newly created vault context
      navigate('/builder', {
        state: {
          formData: initialVaultData,
          vaultId: result.id,
          vaultName: newPlanName,
          returnTo: returnTo // Pass returnTo to builder
        }
      });
    } catch (err) {
      console.error("Failed to create vault:", err);
      setError(err.message || "Failed to create plan. Please try again.");
      // Only reset on error so user can retry
      createInProgressRef.current = false;
      globalCreateInProgress = false;
    } finally {
      setIsCreating(false);
      // Note: We don't reset globalCreateInProgress on success because navigation will unmount the component
    }
  }, [isCreating, newPlanName, pin, jurisdiction, mode, navigate]);

  const content = getModeContent(mode);

  return (
    <>
      <AnimatePresence mode="wait">
        {showGlobe ? (
          <motion.div
            key="globe-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.1, filter: 'blur(10px)' }}
            style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 100, background: '#050505' }}
          >
            <Globe onSelectJurisdiction={handleJurisdictionSelect} />
            <div style={{
              position: 'absolute',
              top: '30%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center',
              pointerEvents: 'none',
              zIndex: 10
            }}>
              <h1 style={{
                fontSize: window.innerWidth <= 480 ? '1.8rem' : window.innerWidth <= 768 ? '2.5rem' : '3.5rem',
                marginBottom: '1rem',
                color: '#ffffff',
                textShadow: '0 0 20px rgba(0,0,0,0.8)',
                padding: window.innerWidth <= 480 ? '0 1rem' : '0'
              }}>Where is your legacy based?</h1>
              <p style={{
                fontSize: window.innerWidth <= 480 ? '0.95rem' : '1.2rem',
                opacity: 0.8,
                color: 'rgba(235, 235, 245, 0.80)',
                padding: window.innerWidth <= 480 ? '0 1rem' : '0'
              }}>Select your jurisdiction to continue</p>
            </div>


            {/* Back Button */}
            <motion.button
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              onClick={() => navigate(returnTo || '/estate')}
              style={{
                position: 'fixed',
                top: '20px',
                left: '20px',
                zIndex: 1001,
                background: 'rgba(5, 5, 5, 0.6)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(10px)',
                color: '#ffffff',
                padding: '10px 20px',
                borderRadius: '30px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.9rem',
                fontWeight: '500',
                transition: 'all 0.2s ease'
              }}
              whileHover={{ scale: 1.05, background: 'rgba(255, 255, 255, 0.1)' }}
              whileTap={{ scale: 0.95 }}
            >
              <span>←</span>
              <span>Back to Dashboard</span>
            </motion.button>
          </motion.div>
        ) : showUSAMap ? (
          <motion.div
            key="usa-map-view"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 100, background: '#050505' }}
          >
            <USAMap
              onSelectState={handleStateSelect}
              onBack={() => {
                setShowUSAMap(false);
                setShowGlobe(true);
              }}
            />
          </motion.div>
        ) : showSwitzerlandMap ? (
          <motion.div
            key="switzerland-map-view"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 100, background: '#050505' }}
          >
            <SwitzerlandMap
              onSelectCanton={handleCantonSelect}
              onBack={() => {
                setShowSwitzerlandMap(false);
                setShowGlobe(true);
              }}
            />
          </motion.div>
        ) : (
          <motion.div key="main-view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ width: '100vw', height: '100vh' }}>
            <Canvas shadows dpr={[1, 2]} style={{ width: '100%', height: '100%' }}>
              <color attach="background" args={['#050505']} />
              <PerspectiveCamera makeDefault position={[0, 0, 10]} fov={50} />

              <ScrollControls pages={5} damping={0.2}>
                <Suspense fallback={null}>
                  <Scene mode={mode} />
                  <Environment preset="city" />
                </Suspense>

                {/* Scrollable HTML Content */}
                <Scroll html style={{ width: '100%' }}>
                  <div className="scroll-content">
                    {/* Hero Section (Page 1) */}
                    <section className="hero-section" style={{ height: '100vh' }}>
                      <div className="hero-content">
                        {jurisdiction && (
                          <div style={{
                            position: 'absolute',
                            top: '100px',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            fontSize: window.innerWidth <= 480 ? '0.75rem' : '0.9rem',
                            opacity: 0.6,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            cursor: 'pointer',
                            zIndex: 10,
                            color: '#cfb53b',
                            background: 'rgba(0,0,0,0.5)',
                            padding: '8px 16px',
                            borderRadius: '20px',
                            border: '1px solid rgba(207, 181, 59, 0.3)'
                          }} onClick={() => setShowGlobe(true)}>
                            <span>Jurisdiction: {jurisdiction.toUpperCase()}</span>
                            <span style={{ textDecoration: 'underline', fontSize: window.innerWidth <= 480 ? '0.7rem' : 'inherit' }}>[Change]</span>
                          </div>
                        )}

                        <AnimatePresence mode="wait">
                          <motion.div
                            key={mode}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                          >
                            <h1 style={{ fontSize: window.innerWidth <= 480 ? '2rem' : window.innerWidth <= 768 ? '3rem' : '5rem', marginBottom: '1rem', wordWrap: 'break-word', color: '#ffffff' }}>{content.title}</h1>
                            <p style={{ fontSize: window.innerWidth <= 480 ? '0.95rem' : window.innerWidth <= 768 ? '1.2rem' : '1.5rem', color: 'rgba(235, 235, 245, 0.60)' }}>{content.desc}</p>
                            <motion.button
                              className="get-started-btn"
                              onClick={handleCreateContract}
                              disabled={isCreating}
                              style={{
                                marginTop: '2rem',
                                padding: window.innerWidth <= 480 ? '0.8rem 1.5rem' : '1rem 2.5rem',
                                fontSize: window.innerWidth <= 480 ? '0.85rem' : '1.1rem',
                                background: isCreating ? '#666' : 'var(--color-accent)',
                                color: '#000',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: isCreating ? 'not-allowed' : 'pointer',
                                fontWeight: '600',
                                textTransform: 'uppercase',
                                letterSpacing: '1px',
                                whiteSpace: window.innerWidth <= 480 ? 'normal' : 'nowrap'
                              }}
                              whileHover={!isCreating ? { scale: 1.05 } : {}}
                              whileTap={!isCreating ? { scale: 0.95 } : {}}
                            >
                              {isCreating ? 'Creating Plan...' : 'Create Inheritance Contract'}
                            </motion.button>
                            {error && (
                              <motion.p
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                style={{
                                  marginTop: '1rem',
                                  color: '#ff6b6b',
                                  fontSize: '0.9rem',
                                  background: 'rgba(255, 107, 107, 0.1)',
                                  padding: '0.75rem 1rem',
                                  borderRadius: '8px',
                                  border: '1px solid rgba(255, 107, 107, 0.3)'
                                }}
                              >
                                {error}
                              </motion.p>
                            )}
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    </section>

                    {/* Info Sections (Pages 2-4) */}
                    <InfoSection mode={mode} />

                    {/* Contact Section (Page 5) */}
                    <ContactSection />
                  </div>
                </Scroll>
              </ScrollControls>
            </Canvas>

            {/* Fixed Header */}
            <header className="fixed-header">
              <div className="logo-container">
                <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '1rem', textDecoration: 'none' }}>
                  <img
                    src="/assets/logo-geometric.png"
                    alt="Heir Logo"
                    className="logo-img"
                  />
                  <img
                    src="/assets/logo-text-en.png"
                    alt="HEIR"
                    className="logo-img"
                  />
                </Link>
              </div>
              <Link to="/builder" style={{ marginLeft: 'auto' }}>
                <button style={{ marginRight: '1rem' }}>Builder</button>
              </Link>
            </header>

            {/* Fixed Footer / Mode Navigator */}
            <footer className="fixed-footer ui-element">
              <div className="mode-navigator">
                <button
                  className="nav-arrow"
                  onClick={() => {
                    const currentIndex = MODES.indexOf(mode);
                    const prevIndex = (currentIndex - 1 + MODES.length) % MODES.length;
                    setMode(MODES[prevIndex]);
                  }}
                >
                  ←
                </button>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                  <button
                    className="current-mode-display"
                    onClick={() => setIsMenuOpen(true)}
                  >
                    <span className="mode-label">Inheritance Mode</span>
                    <span className="mode-value">{mode.charAt(0).toUpperCase() + mode.slice(1)}</span>
                  </button>

                  <div className="mode-dots" style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                    {MODES.map((m) => (
                      <motion.button
                        key={m}
                        className={`mode-dot ${mode === m ? 'active' : ''}`}
                        onClick={() => setMode(m)}
                        initial={false}
                        animate={{
                          scale: mode === m ? 1.2 : 1,
                          backgroundColor: mode === m ? '#cfb53b' : 'rgba(255, 255, 255, 0.2)'
                        }}
                        whileHover={{ scale: 1.2, backgroundColor: 'rgba(255, 255, 255, 0.5)' }}
                        style={{
                          borderRadius: '50%',
                          border: 'none',
                          cursor: 'pointer'
                        }}
                        title={m.charAt(0).toUpperCase() + m.slice(1)}
                      />
                    ))}
                  </div>
                </div>

                <button
                  className="nav-arrow"
                  onClick={() => {
                    const currentIndex = MODES.indexOf(mode);
                    const nextIndex = (currentIndex + 1) % MODES.length;
                    setMode(MODES[nextIndex]);
                  }}
                >
                  →
                </button>
              </div>
            </footer>

            {/* Full Screen Menu Overlay */}
            <AnimatePresence>
              {isMenuOpen && (
                <motion.div
                  className="menu-overlay ui-element"
                  initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
                  animate={{ opacity: 1, backdropFilter: 'blur(20px)' }}
                  exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
                >
                  <button className="close-menu-btn" onClick={() => setIsMenuOpen(false)}>×</button>
                  <div className="menu-grid">
                    {MODES.map((m) => (
                      <button
                        key={m}
                        className={`menu-item ${mode === m ? 'active' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation(); // Prevent bubbling
                          setMode(m);
                          setTimeout(() => setIsMenuOpen(false), 100); // Small delay for visual feedback
                        }}
                      >
                        {m.charAt(0).toUpperCase() + m.slice(1)}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence >
    </>
  );
}

export default JurisdictionSelector;