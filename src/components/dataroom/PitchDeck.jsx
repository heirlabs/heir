import React, { useState, useEffect, useCallback } from 'react';

// Mobile overlay styles
const mobileOverlayStyles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #0a0a0a 100%)',
    zIndex: 99999,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 20px',
    textAlign: 'center',
  },
  rotateIcon: {
    fontSize: '80px',
    marginBottom: '24px',
    animation: 'rotatePhone 2s ease-in-out infinite',
  },
  title: {
    color: '#fff',
    fontSize: '28px',
    fontWeight: '700',
    marginBottom: '16px',
    fontFamily: "'Playfair Display', Georgia, serif",
  },
  subtitle: {
    color: '#888',
    fontSize: '16px',
    lineHeight: 1.6,
    maxWidth: '280px',
    marginBottom: '32px',
  },
  steps: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    marginBottom: '32px',
  },
  step: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    background: 'rgba(212, 175, 55, 0.1)',
    border: '1px solid rgba(212, 175, 55, 0.3)',
    borderRadius: '12px',
    padding: '16px 24px',
    color: '#fff',
    fontSize: '16px',
  },
  stepNumber: {
    width: '28px',
    height: '28px',
    background: '#d4af37',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '14px',
    fontWeight: '700',
    color: '#0a0a0a',
    flexShrink: 0,
  },
  skipButton: {
    background: 'transparent',
    border: '1px solid rgba(255, 255, 255, 0.3)',
    borderRadius: '8px',
    padding: '12px 24px',
    color: '#888',
    fontSize: '14px',
    cursor: 'pointer',
    marginTop: '16px',
  },
  familyIcon: {
    fontSize: '60px',
    marginBottom: '16px',
  },
};

// Add CSS keyframes for rotation animation
const rotateKeyframes = `
  @keyframes rotatePhone {
    0%, 100% { transform: rotate(0deg); }
    25% { transform: rotate(-15deg); }
    75% { transform: rotate(90deg); }
  }
`;

// Styles must be defined BEFORE they are used
const slideStyles = {
  // Common slide styles
  slide: {
    width: '100%',
    height: '100%',
    padding: 'clamp(20px, 4vh, 60px) clamp(20px, 4vw, 80px)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
    overflow: 'auto',
  },
  slideTitle: {
    color: '#fff',
    fontSize: 'clamp(24px, 5vw, 48px)',
    fontWeight: '700',
    marginBottom: 'clamp(16px, 3vh, 40px)',
    textAlign: 'center',
  },

  // Title slide
  titleSlide: {
    width: '100%',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 'clamp(10px, 2vh, 20px)',
    padding: 'clamp(16px, 3vh, 40px)',
    boxSizing: 'border-box',
  },
  familyIcon: {
    fontSize: 'clamp(50px, 10vw, 100px)',
  },
  mainTitle: {
    color: '#fff',
    fontSize: 'clamp(40px, 10vw, 96px)',
    fontWeight: '800',
    margin: 0,
    fontFamily: "'Playfair Display', Georgia, serif",
    letterSpacing: '-2px',
  },
  tagline: {
    color: '#d4af37',
    fontSize: 'clamp(14px, 3vw, 28px)',
    margin: 0,
    textTransform: 'uppercase',
    letterSpacing: 'clamp(2px, 0.5vw, 4px)',
  },
  badge: {
    marginTop: 'clamp(16px, 3vh, 40px)',
    background: 'rgba(212, 175, 55, 0.1)',
    border: '1px solid rgba(212, 175, 55, 0.3)',
    borderRadius: '30px',
    padding: 'clamp(10px, 1.5vh, 16px) clamp(16px, 3vw, 32px)',
    color: '#fff',
    fontSize: 'clamp(12px, 2vw, 18px)',
  },

  // Stats
  heroStat: {
    textAlign: 'center',
    marginBottom: 'clamp(16px, 3vh, 40px)',
  },
  statNumber: {
    display: 'block',
    color: '#d4af37',
    fontSize: 'clamp(40px, 10vw, 96px)',
    fontWeight: '800',
    lineHeight: 1,
  },
  statLabel: {
    display: 'block',
    color: '#888',
    fontSize: 'clamp(14px, 2.5vw, 24px)',
    marginTop: 'clamp(8px, 1.5vh, 16px)',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 'clamp(10px, 2vw, 24px)',
    width: '100%',
    maxWidth: '1000px',
  },
  statBox: {
    background: 'rgba(20, 20, 20, 0.8)',
    border: '1px solid rgba(212, 175, 55, 0.2)',
    borderRadius: 'clamp(8px, 1.5vw, 16px)',
    padding: 'clamp(12px, 2vw, 24px)',
    textAlign: 'center',
  },
  statValue: {
    display: 'block',
    color: '#d4af37',
    fontSize: 'clamp(18px, 4vw, 36px)',
    fontWeight: '700',
  },
  statDesc: {
    display: 'block',
    color: '#999',
    fontSize: 'clamp(10px, 1.5vw, 16px)',
    marginTop: 'clamp(4px, 1vh, 8px)',
  },

  // Scenario list
  scenarioList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'clamp(8px, 1.5vh, 20px)',
    width: '100%',
    maxWidth: '800px',
  },
  scenarioRow: {
    display: 'grid',
    gridTemplateColumns: 'clamp(30px, 5vw, 50px) minmax(100px, 200px) clamp(24px, 4vw, 40px) 1fr',
    alignItems: 'center',
    background: 'rgba(20, 20, 20, 0.8)',
    border: '1px solid rgba(212, 175, 55, 0.2)',
    borderRadius: 'clamp(8px, 1.5vw, 12px)',
    padding: 'clamp(10px, 2vw, 20px)',
  },
  scenarioIcon: {
    fontSize: 'clamp(18px, 3vw, 28px)',
  },
  scenarioName: {
    color: '#fff',
    fontSize: 'clamp(12px, 2vw, 20px)',
    fontWeight: '600',
  },
  scenarioArrow: {
    color: '#d4af37',
    fontSize: 'clamp(16px, 2.5vw, 24px)',
    textAlign: 'center',
  },
  scenarioOutcome: {
    color: '#999',
    fontSize: 'clamp(11px, 1.8vw, 18px)',
  },
  quote: {
    marginTop: 'clamp(16px, 3vh, 40px)',
    color: '#d4af37',
    fontSize: 'clamp(14px, 2.5vw, 24px)',
    fontStyle: 'italic',
    textAlign: 'center',
  },

  // Pillars
  pillarsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 'clamp(12px, 2vw, 32px)',
    width: '100%',
    maxWidth: '1000px',
  },
  pillar: {
    background: 'rgba(20, 20, 20, 0.8)',
    border: '1px solid rgba(212, 175, 55, 0.2)',
    borderRadius: 'clamp(10px, 1.5vw, 16px)',
    padding: 'clamp(12px, 2vw, 32px)',
    textAlign: 'center',
  },
  pillarIcon: {
    fontSize: 'clamp(28px, 5vw, 48px)',
    display: 'block',
    marginBottom: 'clamp(8px, 1.5vh, 16px)',
  },
  pillarTitle: {
    color: '#fff',
    fontSize: 'clamp(12px, 2vw, 20px)',
    fontWeight: '600',
    marginBottom: 'clamp(8px, 1.5vh, 16px)',
  },
  pillarList: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    color: '#999',
    fontSize: 'clamp(10px, 1.5vw, 16px)',
    lineHeight: 1.8,
  },

  // Flow
  flowContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 'clamp(8px, 1.5vw, 16px)',
    width: '100%',
    maxWidth: '1100px',
    flexWrap: 'nowrap',
  },
  flowStep: {
    background: 'rgba(20, 20, 20, 0.8)',
    border: '1px solid rgba(212, 175, 55, 0.2)',
    borderRadius: 'clamp(10px, 1.5vw, 16px)',
    padding: 'clamp(10px, 2vw, 24px)',
    textAlign: 'center',
    flex: 1,
    minWidth: 0,
    position: 'relative',
  },
  flowIcon: {
    fontSize: 'clamp(20px, 4vw, 36px)',
    marginBottom: 'clamp(4px, 1vh, 8px)',
  },
  flowNumber: {
    position: 'absolute',
    top: 'clamp(-8px, -1vw, -12px)',
    left: 'clamp(-8px, -1vw, -12px)',
    width: 'clamp(20px, 3vw, 32px)',
    height: 'clamp(20px, 3vw, 32px)',
    background: '#d4af37',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontWeight: '700',
    fontSize: 'clamp(10px, 1.5vw, 14px)',
  },
  flowTitle: {
    color: '#fff',
    fontSize: 'clamp(11px, 1.8vw, 18px)',
    fontWeight: '600',
    margin: 'clamp(4px, 1vh, 8px) 0',
  },
  flowDesc: {
    color: '#888',
    fontSize: 'clamp(9px, 1.3vw, 13px)',
    margin: 0,
  },
  flowArrow: {
    color: '#d4af37',
    fontSize: 'clamp(18px, 3vw, 28px)',
    fontWeight: '700',
    flexShrink: 0,
  },

  // Business Model
  modelSubtitle: {
    color: '#888',
    fontSize: 'clamp(14px, 2vw, 20px)',
    marginBottom: 'clamp(16px, 3vh, 40px)',
  },
  revenueGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 'clamp(10px, 2vw, 20px)',
    width: '100%',
    maxWidth: '800px',
    marginBottom: 'clamp(16px, 3vh, 40px)',
  },
  revenueItem: {
    background: 'rgba(20, 20, 20, 0.8)',
    border: '1px solid rgba(212, 175, 55, 0.2)',
    borderRadius: 'clamp(8px, 1.5vw, 12px)',
    padding: 'clamp(12px, 2vw, 24px)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  revenueLabel: {
    color: '#888',
    fontSize: 'clamp(11px, 1.5vw, 16px)',
  },
  revenueValue: {
    color: '#d4af37',
    fontSize: 'clamp(14px, 2vw, 20px)',
    fontWeight: '700',
  },
  targetBox: {
    background: 'linear-gradient(135deg, rgba(212, 175, 55, 0.2) 0%, rgba(212, 175, 55, 0.1) 100%)',
    border: '2px solid #d4af37',
    borderRadius: 'clamp(10px, 1.5vw, 16px)',
    padding: 'clamp(12px, 2vh, 24px) clamp(20px, 4vw, 48px)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 'clamp(4px, 1vh, 8px)',
  },
  targetLabel: {
    color: '#888',
    fontSize: 'clamp(10px, 1.4vw, 14px)',
    textTransform: 'uppercase',
    letterSpacing: 'clamp(1px, 0.2vw, 2px)',
  },
  targetValue: {
    color: '#fff',
    fontSize: 'clamp(20px, 3.5vw, 32px)',
    fontWeight: '700',
  },

  // Market
  tamContainer: {
    marginBottom: 'clamp(20px, 4vh, 48px)',
  },
  tamCircle: {
    width: 'clamp(120px, 20vw, 200px)',
    height: 'clamp(120px, 20vw, 200px)',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, rgba(212, 175, 55, 0.3) 0%, rgba(212, 175, 55, 0.1) 100%)',
    border: '3px solid #d4af37',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tamValue: {
    color: '#fff',
    fontSize: 'clamp(20px, 4vw, 36px)',
    fontWeight: '800',
  },
  tamLabel: {
    color: '#888',
    fontSize: 'clamp(10px, 1.4vw, 14px)',
  },
  marketStats: {
    display: 'flex',
    gap: 'clamp(20px, 5vw, 48px)',
  },
  marketStat: {
    textAlign: 'center',
  },
  marketValue: {
    display: 'block',
    color: '#d4af37',
    fontSize: 'clamp(18px, 3.5vw, 32px)',
    fontWeight: '700',
  },
  marketDesc: {
    display: 'block',
    color: '#888',
    fontSize: 'clamp(10px, 1.4vw, 14px)',
    maxWidth: '150px',
  },

  // Token
  tokenSubtitle: {
    color: '#888',
    fontSize: 'clamp(14px, 2vw, 20px)',
    marginBottom: 'clamp(16px, 3vh, 40px)',
  },
  tokenGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 'clamp(8px, 1.5vw, 20px)',
    width: '100%',
    maxWidth: '900px',
    marginBottom: 'clamp(16px, 3vh, 40px)',
  },
  tokenUse: {
    background: 'rgba(20, 20, 20, 0.8)',
    border: '1px solid rgba(212, 175, 55, 0.2)',
    borderRadius: 'clamp(10px, 1.5vw, 16px)',
    padding: 'clamp(10px, 2vw, 24px)',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    gap: 'clamp(4px, 0.8vh, 8px)',
  },
  tokenIcon: {
    fontSize: 'clamp(22px, 4vw, 36px)',
  },
  tokenName: {
    color: '#fff',
    fontSize: 'clamp(10px, 1.6vw, 16px)',
    fontWeight: '600',
  },
  tokenBenefit: {
    color: '#d4af37',
    fontSize: 'clamp(9px, 1.4vw, 14px)',
  },
  burnBox: {
    background: 'rgba(212, 175, 55, 0.1)',
    border: '1px solid rgba(212, 175, 55, 0.3)',
    borderRadius: '30px',
    padding: 'clamp(10px, 1.5vh, 16px) clamp(16px, 3vw, 32px)',
    display: 'flex',
    alignItems: 'center',
    gap: 'clamp(8px, 1.2vw, 12px)',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  burnIcon: {
    fontSize: 'clamp(16px, 2.5vw, 24px)',
  },
  burnText: {
    color: '#fff',
    fontSize: 'clamp(11px, 1.8vw, 18px)',
  },

  // Competitive Matrix
  matrixContainer: {
    position: 'relative',
    width: '100%',
    maxWidth: '700px',
  },
  matrixGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 'clamp(8px, 1.5vw, 16px)',
  },
  matrixQuadrant: {
    background: 'rgba(20, 20, 20, 0.8)',
    border: '1px solid rgba(212, 175, 55, 0.2)',
    borderRadius: 'clamp(10px, 1.5vw, 16px)',
    padding: 'clamp(14px, 2.5vw, 32px)',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    gap: 'clamp(4px, 0.8vh, 8px)',
  },
  quadrantHighlight: {
    background: 'linear-gradient(135deg, rgba(212, 175, 55, 0.3) 0%, rgba(212, 175, 55, 0.1) 100%)',
    border: '2px solid #d4af37',
  },
  quadrantLabel: {
    color: '#fff',
    fontSize: 'clamp(12px, 1.8vw, 18px)',
    fontWeight: '600',
  },
  quadrantPlayers: {
    color: '#888',
    fontSize: 'clamp(10px, 1.4vw, 14px)',
  },
  axisLabel: {
    marginTop: 'clamp(12px, 2vh, 24px)',
    textAlign: 'center',
    color: '#666',
    fontSize: 'clamp(9px, 1.2vw, 12px)',
    textTransform: 'uppercase',
    letterSpacing: 'clamp(1px, 0.2vw, 2px)',
  },
  axisX: {
    display: 'block',
  },
  axisY: {
    display: 'block',
    marginTop: 'clamp(4px, 0.8vh, 8px)',
  },

  // Traction
  tractionGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'clamp(10px, 1.5vh, 20px)',
    width: '100%',
    maxWidth: '600px',
  },
  tractionItem: {
    background: 'rgba(20, 20, 20, 0.8)',
    border: '1px solid rgba(212, 175, 55, 0.2)',
    borderRadius: 'clamp(8px, 1.5vw, 12px)',
    padding: 'clamp(12px, 2vw, 24px)',
    display: 'flex',
    alignItems: 'center',
    gap: 'clamp(10px, 1.5vw, 16px)',
  },
  tractionCheck: {
    fontSize: 'clamp(18px, 3vw, 28px)',
  },
  tractionText: {
    color: '#fff',
    fontSize: 'clamp(14px, 2vw, 20px)',
  },

  // Roadmap
  roadmapGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 'clamp(8px, 1.5vw, 20px)',
    width: '100%',
    maxWidth: '1000px',
  },
  roadmapQuarter: {
    background: 'rgba(20, 20, 20, 0.8)',
    border: '1px solid rgba(212, 175, 55, 0.2)',
    borderRadius: 'clamp(10px, 1.5vw, 16px)',
    padding: 'clamp(12px, 2vw, 24px)',
  },
  roadmapQ: {
    color: '#d4af37',
    fontSize: 'clamp(14px, 2.5vw, 24px)',
    fontWeight: '700',
    marginBottom: 'clamp(8px, 1.5vh, 16px)',
  },
  roadmapList: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
  },
  roadmapItem: {
    color: '#c5c5c5',
    fontSize: 'clamp(9px, 1.4vw, 14px)',
    marginBottom: 'clamp(4px, 0.8vh, 8px)',
    paddingLeft: 'clamp(10px, 1.5vw, 16px)',
    position: 'relative',
  },

  // Ask
  askContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 'clamp(20px, 4vh, 48px)',
  },
  askMain: {
    textAlign: 'center',
  },
  askAmount: {
    display: 'block',
    color: '#d4af37',
    fontSize: 'clamp(48px, 12vw, 120px)',
    fontWeight: '800',
    lineHeight: 1,
  },
  askTerms: {
    display: 'block',
    color: '#888',
    fontSize: 'clamp(14px, 2.5vw, 24px)',
    marginTop: 'clamp(8px, 1.5vh, 16px)',
  },
  useOfFunds: {
    background: 'rgba(20, 20, 20, 0.8)',
    border: '1px solid rgba(212, 175, 55, 0.2)',
    borderRadius: 'clamp(10px, 1.5vw, 16px)',
    padding: 'clamp(16px, 3vw, 32px)',
    width: '100%',
    maxWidth: '600px',
  },
  uofTitle: {
    color: '#fff',
    fontSize: 'clamp(12px, 1.8vw, 18px)',
    fontWeight: '600',
    marginBottom: 'clamp(12px, 2vh, 24px)',
    textAlign: 'center',
  },
  uofGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 'clamp(8px, 1.5vw, 16px)',
  },
  uofItem: {
    textAlign: 'center',
  },
  uofPercent: {
    display: 'block',
    color: '#d4af37',
    fontSize: 'clamp(16px, 3vw, 28px)',
    fontWeight: '700',
  },
  uofLabel: {
    display: 'block',
    color: '#888',
    fontSize: 'clamp(9px, 1.2vw, 12px)',
    marginTop: 'clamp(2px, 0.4vh, 4px)',
  },

  // Why Now
  whyNowGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 'clamp(12px, 2vw, 24px)',
    width: '100%',
    maxWidth: '800px',
  },
  whyNowItem: {
    background: 'rgba(20, 20, 20, 0.8)',
    border: '1px solid rgba(212, 175, 55, 0.2)',
    borderRadius: 'clamp(10px, 1.5vw, 16px)',
    padding: 'clamp(16px, 2.5vw, 32px)',
    textAlign: 'center',
  },
  whyNowIcon: {
    fontSize: 'clamp(28px, 5vw, 48px)',
    display: 'block',
    marginBottom: 'clamp(8px, 1.5vh, 16px)',
  },
  whyNowTitle: {
    color: '#fff',
    fontSize: 'clamp(12px, 2vw, 20px)',
    fontWeight: '600',
    margin: '0 0 clamp(4px, 0.8vh, 8px) 0',
  },
  whyNowDesc: {
    color: '#999',
    fontSize: 'clamp(10px, 1.5vw, 16px)',
    margin: 0,
    lineHeight: 1.6,
  },

  // Vision
  visionStatement: {
    color: '#fff',
    fontSize: 'clamp(18px, 3.5vw, 32px)',
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 1.6,
    maxWidth: '900px',
    marginBottom: 'clamp(20px, 4vh, 48px)',
  },
  visionBadge: {
    background: 'linear-gradient(135deg, rgba(212, 175, 55, 0.2) 0%, rgba(212, 175, 55, 0.1) 100%)',
    border: '2px solid #d4af37',
    borderRadius: '30px',
    padding: 'clamp(12px, 2vh, 20px) clamp(20px, 4vw, 40px)',
    color: '#d4af37',
    fontSize: 'clamp(11px, 1.8vw, 18px)',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 'clamp(1px, 0.2vw, 2px)',
  },

  // Contact
  contactTitle: {
    color: '#fff',
    fontSize: 'clamp(28px, 5vw, 48px)',
    fontWeight: '700',
    margin: 0,
  },
  contactGrid: {
    display: 'flex',
    gap: 'clamp(20px, 5vw, 48px)',
    marginTop: 'clamp(16px, 3vh, 32px)',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  contactItem: {
    textAlign: 'center',
  },
  contactLabel: {
    display: 'block',
    color: '#999',
    fontSize: 'clamp(10px, 1.5vw, 15px)',
    textTransform: 'uppercase',
    letterSpacing: 'clamp(1px, 0.2vw, 2px)',
    marginBottom: 'clamp(4px, 0.8vh, 8px)',
  },
  contactValue: {
    display: 'block',
    color: '#d4af37',
    fontSize: 'clamp(12px, 2vw, 20px)',
    fontWeight: '600',
  },
  ctaText: {
    color: '#888',
    fontSize: 'clamp(12px, 1.8vw, 18px)',
    marginTop: 'clamp(20px, 4vh, 48px)',
  },
};

const containerStyles = {
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  controls: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 24px',
    background: 'rgba(20, 20, 20, 0.8)',
    borderRadius: '12px',
    border: '1px solid rgba(212, 175, 55, 0.2)',
  },
  slideCounter: {
    color: '#999',
    fontSize: '16px',
    fontFamily: "'Inter', sans-serif",
  },
  buttonGroup: {
    display: 'flex',
    gap: '10px',
  },
  navBtn: {
    background: 'rgba(212, 175, 55, 0.1)',
    border: '1px solid rgba(212, 175, 55, 0.3)',
    borderRadius: '8px',
    padding: '12px 24px',
    color: '#fff',
    cursor: 'pointer',
    fontSize: '16px',
    transition: 'all 0.2s',
    fontFamily: "'Inter', sans-serif",
  },
  fullscreenBtn: {
    background: 'linear-gradient(135deg, #d4af37 0%, #b8962f 100%)',
    border: 'none',
    borderRadius: '8px',
    padding: '12px 24px',
    color: '#0a0a0a',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: '600',
    fontFamily: "'Inter', sans-serif",
  },
  slideContainer: {
    aspectRatio: '16/9',
    background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #0a0a0a 100%)',
    borderRadius: '16px',
    border: '1px solid rgba(212, 175, 55, 0.3)',
    overflow: 'hidden',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenSlide: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100vw',
    height: '100vh',
    aspectRatio: 'auto', // Remove aspect ratio constraint in fullscreen
    zIndex: 9999,
    borderRadius: 0,
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbnails: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  thumbnail: {
    width: '44px',
    height: '44px',
    background: 'rgba(20, 20, 20, 0.8)',
    border: '1px solid rgba(212, 175, 55, 0.2)',
    borderRadius: '8px',
    color: '#999',
    cursor: 'pointer',
    fontSize: '15px',
    transition: 'all 0.2s',
  },
  thumbnailActive: {
    background: 'rgba(212, 175, 55, 0.2)',
    borderColor: '#d4af37',
    color: '#fff',
  },
  instructions: {
    textAlign: 'center',
    color: '#888',
    fontSize: '14px',
  },
};

// Now define SLIDES after styles are defined
const SLIDES = [
  // Slide 1: Title
  {
    id: 'title',
    content: (
      <div style={slideStyles.titleSlide}>
        <span style={slideStyles.familyIcon}>👨‍👩‍👧‍👦</span>
        <h1 style={slideStyles.mainTitle}>HEIR</h1>
        <p style={slideStyles.tagline}>The Future of Intelligent Inheritance</p>
        <div style={slideStyles.badge}>
          Seed Round | $1M @ $10M Valuation
        </div>
      </div>
    ),
  },
  // Slide 2: The Problem
  {
    id: 'problem',
    content: (
      <div style={slideStyles.slide}>
        <h2 style={slideStyles.slideTitle}>The Problem</h2>
        <p style={slideStyles.heroStat}>
          <span style={slideStyles.statNumber}>$84T</span>
          <span style={slideStyles.statLabel}>in wealth transfer. Zero infrastructure for crypto.</span>
        </p>
        <div style={slideStyles.statsGrid}>
          <div style={slideStyles.statBox}>
            <span style={slideStyles.statValue}>4M</span>
            <span style={slideStyles.statDesc}>Americans die each year</span>
          </div>
          <div style={slideStyles.statBox}>
            <span style={slideStyles.statValue}>20%+</span>
            <span style={slideStyles.statDesc}>now hold cryptocurrency</span>
          </div>
          <div style={slideStyles.statBox}>
            <span style={slideStyles.statValue}>12-18mo</span>
            <span style={slideStyles.statDesc}>average probate time</span>
          </div>
          <div style={slideStyles.statBox}>
            <span style={slideStyles.statValue}>$100B+</span>
            <span style={slideStyles.statDesc}>in crypto permanently lost</span>
          </div>
        </div>
      </div>
    ),
  },
  // Slide 3: The Stakes
  {
    id: 'stakes',
    content: (
      <div style={slideStyles.slide}>
        <h2 style={slideStyles.slideTitle}>What Happens When You Die?</h2>
        <div style={slideStyles.scenarioList}>
          {[
            { scenario: 'Paper seed phrase', outcome: 'Lost, stolen, or unreadable', icon: '📝' },
            { scenario: 'Letter to family', outcome: 'No legal validity, disputes', icon: '✉️' },
            { scenario: 'Coinbase Custody', outcome: 'Counterparty risk, delays', icon: '🏦' },
            { scenario: 'Nothing', outcome: 'Assets lost forever', icon: '❌' },
          ].map((item, i) => (
            <div key={i} style={slideStyles.scenarioRow}>
              <span style={slideStyles.scenarioIcon}>{item.icon}</span>
              <span style={slideStyles.scenarioName}>{item.scenario}</span>
              <span style={slideStyles.scenarioArrow}>→</span>
              <span style={slideStyles.scenarioOutcome}>{item.outcome}</span>
            </div>
          ))}
        </div>
        <p style={slideStyles.quote}>
          "Not your keys, not your coins. But also... not your kids' coins."
        </p>
      </div>
    ),
  },
  // Slide 4: The Solution
  {
    id: 'solution',
    content: (
      <div style={slideStyles.slide}>
        <h2 style={slideStyles.slideTitle}>HEIR: Legal + Crypto Inheritance</h2>
        <div style={slideStyles.pillarsGrid}>
          <div style={slideStyles.pillar}>
            <span style={slideStyles.pillarIcon}>📜</span>
            <h3 style={slideStyles.pillarTitle}>Legal Documents</h3>
            <ul style={slideStyles.pillarList}>
              <li>Court-valid wills</li>
              <li>190+ jurisdictions</li>
              <li>11 inheritance frameworks</li>
            </ul>
          </div>
          <div style={slideStyles.pillar}>
            <span style={slideStyles.pillarIcon}>⚡</span>
            <h3 style={slideStyles.pillarTitle}>Smart Contracts</h3>
            <ul style={slideStyles.pillarList}>
              <li>Non-custodial vaults</li>
              <li>Automated distribution</li>
              <li>Multi-chain support</li>
            </ul>
          </div>
          <div style={slideStyles.pillar}>
            <span style={slideStyles.pillarIcon}>🔮</span>
            <h3 style={slideStyles.pillarTitle}>Oracle Network</h3>
            <ul style={slideStyles.pillarList}>
              <li>Death verification</li>
              <li>Dead man's switch</li>
              <li>5-of-9 consensus</li>
            </ul>
          </div>
        </div>
      </div>
    ),
  },
  // Slide 5: How It Works
  {
    id: 'howitworks',
    content: (
      <div style={slideStyles.slide}>
        <h2 style={slideStyles.slideTitle}>How It Works</h2>
        <div style={slideStyles.flowContainer}>
          {[
            { step: '1', title: 'Create', desc: 'Define assets, beneficiaries, conditions', icon: '✏️' },
            { step: '2', title: 'Deploy', desc: 'Smart contract + legal docs generated', icon: '🚀' },
            { step: '3', title: 'Live', desc: 'Dead man\'s switch monitors "Proof of Life"', icon: '💓' },
            { step: '4', title: 'Execute', desc: 'On death verification, assets transfer instantly', icon: '✅' },
          ].map((item, i) => (
            <React.Fragment key={i}>
              <div style={slideStyles.flowStep}>
                <div style={slideStyles.flowIcon}>{item.icon}</div>
                <div style={slideStyles.flowNumber}>{item.step}</div>
                <h4 style={slideStyles.flowTitle}>{item.title}</h4>
                <p style={slideStyles.flowDesc}>{item.desc}</p>
              </div>
              {i < 3 && <div style={slideStyles.flowArrow}>→</div>}
            </React.Fragment>
          ))}
        </div>
      </div>
    ),
  },
  // Slide 6: Business Model
  {
    id: 'businessmodel',
    content: (
      <div style={slideStyles.slide}>
        <h2 style={slideStyles.slideTitle}>Business Model</h2>
        <p style={slideStyles.modelSubtitle}>AUM Fees + Consortium Revenue Share</p>
        <div style={slideStyles.revenueGrid}>
          <div style={slideStyles.revenueItem}>
            <span style={slideStyles.revenueLabel}>AUM Fee (Annual)</span>
            <span style={slideStyles.revenueValue}>0.25% - 0.5%</span>
          </div>
          <div style={slideStyles.revenueItem}>
            <span style={slideStyles.revenueLabel}>Consortium Rev Share</span>
            <span style={slideStyles.revenueValue}>50-75% Y1 → 20-35% Y2+</span>
          </div>
          <div style={slideStyles.revenueItem}>
            <span style={slideStyles.revenueLabel}>X402 Insurance Commission</span>
            <span style={slideStyles.revenueValue}>30% to partners</span>
          </div>
          <div style={slideStyles.revenueItem}>
            <span style={slideStyles.revenueLabel}>Execution Fee</span>
            <span style={slideStyles.revenueValue}>1% of estate value</span>
          </div>
        </div>
        <div style={slideStyles.targetBox}>
          <span style={slideStyles.targetLabel}>Target</span>
          <span style={slideStyles.targetValue}>$1B TVL → $5M ARR by Year 2</span>
        </div>
      </div>
    ),
  },
  // Slide 7: Market Opportunity
  {
    id: 'market',
    content: (
      <div style={slideStyles.slide}>
        <h2 style={slideStyles.slideTitle}>Market Opportunity</h2>
        <div style={slideStyles.tamContainer}>
          <div style={slideStyles.tamCircle}>
            <span style={slideStyles.tamValue}>$500B+</span>
            <span style={slideStyles.tamLabel}>TAM Annually</span>
          </div>
        </div>
        <div style={slideStyles.marketStats}>
          <div style={slideStyles.marketStat}>
            <span style={slideStyles.marketValue}>$84T</span>
            <span style={slideStyles.marketDesc}>wealth transfer over 25 years</span>
          </div>
          <div style={slideStyles.marketStat}>
            <span style={slideStyles.marketValue}>$3.2T</span>
            <span style={slideStyles.marketDesc}>crypto market cap</span>
          </div>
          <div style={slideStyles.marketStat}>
            <span style={slideStyles.marketValue}>1.5M</span>
            <span style={slideStyles.marketDesc}>estate planning professionals (US)</span>
          </div>
        </div>
      </div>
    ),
  },
  // Slide 8: Token Economics
  {
    id: 'token',
    content: (
      <div style={slideStyles.slide}>
        <h2 style={slideStyles.slideTitle}>HEIR Token & AIR NFTs</h2>
        <p style={slideStyles.tokenSubtitle}>100B Supply | 25.75% Circulating at TGE | $2M FDV</p>
        <div style={slideStyles.tokenGrid}>
          <div style={slideStyles.tokenUse}>
            <span style={slideStyles.tokenIcon}>🎫</span>
            <span style={slideStyles.tokenName}>AIR NFT Minting</span>
            <span style={slideStyles.tokenBenefit}>Lock tokens → Get tiered NFTs + bonuses</span>
          </div>
          <div style={slideStyles.tokenUse}>
            <span style={slideStyles.tokenIcon}>🔒</span>
            <span style={slideStyles.tokenName}>Staking</span>
            <span style={slideStyles.tokenBenefit}>46B tokens locked, 1% max APY over 5 years</span>
          </div>
          <div style={slideStyles.tokenUse}>
            <span style={slideStyles.tokenIcon}>🚀</span>
            <span style={slideStyles.tokenName}>Platform Access</span>
            <span style={slideStyles.tokenBenefit}>Wealth management & portfolio tools</span>
          </div>
          <div style={slideStyles.tokenUse}>
            <span style={slideStyles.tokenIcon}>🗳️</span>
            <span style={slideStyles.tokenName}>Governance</span>
            <span style={slideStyles.tokenBenefit}>Vote on protocol decisions</span>
          </div>
        </div>
        <div style={slideStyles.burnBox}>
          <span style={slideStyles.burnIcon}>✈️</span>
          <span style={slideStyles.burnText}>AIR NFT Tiers: Train → Boat → Plane → Rocket (50-300% bonus potential)</span>
        </div>
      </div>
    ),
  },
  // Slide 9: Competitive Landscape
  {
    id: 'competitive',
    content: (
      <div style={slideStyles.slide}>
        <h2 style={slideStyles.slideTitle}>We Own the Intersection</h2>
        <div style={slideStyles.matrixContainer}>
          <div style={slideStyles.matrixGrid}>
            <div style={slideStyles.matrixQuadrant}>
              <span style={slideStyles.quadrantLabel}>Traditional Estate</span>
              <span style={slideStyles.quadrantPlayers}>Trust & Will, LegalZoom</span>
            </div>
            <div style={{ ...slideStyles.matrixQuadrant, ...slideStyles.quadrantHighlight }}>
              <span style={slideStyles.quadrantLabel}>HEIR</span>
              <span style={slideStyles.quadrantPlayers}>★ Only player here ★</span>
            </div>
            <div style={slideStyles.matrixQuadrant}>
              <span style={slideStyles.quadrantLabel}>Custodial</span>
              <span style={slideStyles.quadrantPlayers}>Coinbase Custody</span>
            </div>
            <div style={slideStyles.matrixQuadrant}>
              <span style={slideStyles.quadrantLabel}>Crypto Tools</span>
              <span style={slideStyles.quadrantPlayers}>Safe, Sarcophagus</span>
            </div>
          </div>
          <div style={slideStyles.axisLabel}>
            <span style={slideStyles.axisX}>CENTRALIZED ←→ DECENTRALIZED</span>
            <span style={slideStyles.axisY}>LEGAL VALIDITY ↑</span>
          </div>
        </div>
      </div>
    ),
  },
  // Slide 10: Traction
  {
    id: 'traction',
    content: (
      <div style={slideStyles.slide}>
        <h2 style={slideStyles.slideTitle}>Traction</h2>
        <div style={slideStyles.tractionGrid}>
          {[
            { check: '✅', text: 'MVP live on testnet' },
            { check: '✅', text: '3 law firm pilot commitments' },
            { check: '✅', text: '500+ waitlist signups' },
            { check: '✅', text: 'Partnership discussions with exchanges' },
          ].map((item, i) => (
            <div key={i} style={slideStyles.tractionItem}>
              <span style={slideStyles.tractionCheck}>{item.check}</span>
              <span style={slideStyles.tractionText}>{item.text}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  // Slide 11: Roadmap
  {
    id: 'roadmap',
    content: (
      <div style={slideStyles.slide}>
        <h2 style={slideStyles.slideTitle}>2025 Roadmap</h2>
        <div style={slideStyles.roadmapGrid}>
          {[
            { q: 'Q1', items: ['Token launch', 'DEX liquidity', '100 contracts'] },
            { q: 'Q2', items: ['Oracle network', '500 contracts', '$150k ARR'] },
            { q: 'Q3', items: ['Mobile app', 'X402 integration', 'CEX listing'] },
            { q: 'Q4', items: ['DAO governance', 'International', '$2.5M ARR'] },
          ].map((quarter, i) => (
            <div key={i} style={slideStyles.roadmapQuarter}>
              <div style={slideStyles.roadmapQ}>{quarter.q}</div>
              <ul style={slideStyles.roadmapList}>
                {quarter.items.map((item, j) => (
                  <li key={j} style={slideStyles.roadmapItem}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  // Slide 12: The Ask
  {
    id: 'ask',
    content: (
      <div style={slideStyles.slide}>
        <h2 style={slideStyles.slideTitle}>The Ask</h2>
        <div style={slideStyles.askContainer}>
          <div style={slideStyles.askMain}>
            <span style={slideStyles.askAmount}>$1M</span>
            <span style={slideStyles.askTerms}>Seed @ $10M Valuation</span>
          </div>
          <div style={slideStyles.useOfFunds}>
            <h4 style={slideStyles.uofTitle}>Use of Funds</h4>
            <div style={slideStyles.uofGrid}>
              <div style={slideStyles.uofItem}>
                <span style={slideStyles.uofPercent}>40%</span>
                <span style={slideStyles.uofLabel}>Growth & Consortium</span>
              </div>
              <div style={slideStyles.uofItem}>
                <span style={slideStyles.uofPercent}>25%</span>
                <span style={slideStyles.uofLabel}>Liquidity</span>
              </div>
              <div style={slideStyles.uofItem}>
                <span style={slideStyles.uofPercent}>25%</span>
                <span style={slideStyles.uofLabel}>Legal & Ops</span>
              </div>
              <div style={slideStyles.uofItem}>
                <span style={slideStyles.uofPercent}>10%</span>
                <span style={slideStyles.uofLabel}>Development</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
  },
  // Slide 13: Why Now
  {
    id: 'whynow',
    content: (
      <div style={slideStyles.slide}>
        <h2 style={slideStyles.slideTitle}>Why Now?</h2>
        <div style={slideStyles.whyNowGrid}>
          {[
            { icon: '📋', title: 'Regulatory Clarity', desc: 'ETFs approved, institutions entering' },
            { icon: '👴', title: 'Demographic Shift', desc: 'Boomers aging, crypto maturing' },
            { icon: '⚙️', title: 'Tech Maturity', desc: 'Account abstraction, cross-chain standards' },
            { icon: '🏆', title: 'No Leader', desc: 'Market fragmented, category up for grabs' },
          ].map((item, i) => (
            <div key={i} style={slideStyles.whyNowItem}>
              <span style={slideStyles.whyNowIcon}>{item.icon}</span>
              <h4 style={slideStyles.whyNowTitle}>{item.title}</h4>
              <p style={slideStyles.whyNowDesc}>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  // Slide 14: Vision
  {
    id: 'vision',
    content: (
      <div style={slideStyles.slide}>
        <h2 style={slideStyles.slideTitle}>Vision</h2>
        <p style={slideStyles.visionStatement}>
          "In 10 years, every crypto wallet will have an HEIR contract.<br />
          Every estate lawyer will use our platform.<br />
          Every family will have peace of mind."
        </p>
        <div style={slideStyles.visionBadge}>
          The Default Infrastructure for Intelligent Inheritance
        </div>
      </div>
    ),
  },
  // Slide 15: Contact
  {
    id: 'contact',
    content: (
      <div style={slideStyles.titleSlide}>
        <span style={slideStyles.familyIcon}>👨‍👩‍👧‍👦</span>
        <h2 style={slideStyles.contactTitle}>Let's Talk</h2>
        <div style={slideStyles.contactGrid}>
          <div style={slideStyles.contactItem}>
            <span style={slideStyles.contactLabel}>Email</span>
            <span style={slideStyles.contactValue}>contact@heir.es</span>
          </div>
          <div style={slideStyles.contactItem}>
            <span style={slideStyles.contactLabel}>Telegram</span>
            <span style={slideStyles.contactValue}>@heir_es</span>
          </div>
          <div style={slideStyles.contactItem}>
            <span style={slideStyles.contactLabel}>Calendar</span>
            <span style={slideStyles.contactValue}>https://calendly.com/h3irs</span>
          </div>
        </div>
        <p style={slideStyles.ctaText}>Ready to own the future of inheritance?</p>
      </div>
    ),
  },
];

export default function PitchDeck() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobilePortrait, setIsMobilePortrait] = useState(false);
  const [userDismissedOverlay, setUserDismissedOverlay] = useState(false);

  // Check if device is mobile and in portrait mode
  const checkMobilePortrait = useCallback(() => {
    const isMobile = window.innerWidth < 1024; // Consider tablets too
    const isPortrait = window.innerHeight > window.innerWidth;
    setIsMobilePortrait(isMobile && isPortrait);
  }, []);

  // Check fullscreen state
  const checkFullscreen = useCallback(() => {
    setIsFullscreen(!!document.fullscreenElement);
  }, []);

  useEffect(() => {
    // Inject keyframes for animation
    const styleEl = document.createElement('style');
    styleEl.textContent = rotateKeyframes;
    document.head.appendChild(styleEl);
    
    // Initial check
    checkMobilePortrait();
    
    // Listen for orientation and resize changes
    window.addEventListener('resize', checkMobilePortrait);
    window.addEventListener('orientationchange', checkMobilePortrait);
    document.addEventListener('fullscreenchange', checkFullscreen);
    
    return () => {
      window.removeEventListener('resize', checkMobilePortrait);
      window.removeEventListener('orientationchange', checkMobilePortrait);
      document.removeEventListener('fullscreenchange', checkFullscreen);
      document.head.removeChild(styleEl);
    };
  }, [checkMobilePortrait, checkFullscreen]);

  // Auto-enter fullscreen when rotating to landscape on mobile
  useEffect(() => {
    const isMobile = window.innerWidth < 1024 || window.innerHeight < 1024;
    const isLandscape = window.innerWidth > window.innerHeight;
    
    if (isMobile && isLandscape && !isFullscreen && !userDismissedOverlay) {
      // Small delay to let orientation settle
      const timer = setTimeout(() => {
        document.documentElement.requestFullscreen?.().catch(() => {
          // Silently fail if fullscreen request is denied
        });
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isMobilePortrait, isFullscreen, userDismissedOverlay]);

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  }, []);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'ArrowRight' || e.key === ' ') {
      nextSlide();
    } else if (e.key === 'ArrowLeft') {
      prevSlide();
    } else if (e.key === 'Escape') {
      setIsFullscreen(false);
    }
  }, [nextSlide, prevSlide]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
    setIsFullscreen(!isFullscreen);
  };

  const handleEnterPresentation = () => {
    setUserDismissedOverlay(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  };

  // Show mobile portrait overlay
  if (isMobilePortrait && !userDismissedOverlay) {
    return (
      <div style={mobileOverlayStyles.overlay}>
        <span style={mobileOverlayStyles.familyIcon}>👨‍👩‍👧‍👦</span>
        <div style={mobileOverlayStyles.rotateIcon}>📱</div>
        <h2 style={mobileOverlayStyles.title}>Rotate for Best Experience</h2>
        <p style={mobileOverlayStyles.subtitle}>
          This pitch deck is optimized for landscape viewing. Please rotate your device for the full presentation experience.
        </p>
        <div style={mobileOverlayStyles.steps}>
          <div style={mobileOverlayStyles.step}>
            <span style={mobileOverlayStyles.stepNumber}>1</span>
            <span>Rotate your device to landscape</span>
          </div>
          <div style={mobileOverlayStyles.step}>
            <span style={mobileOverlayStyles.stepNumber}>2</span>
            <span>Fullscreen will activate automatically</span>
          </div>
          <div style={mobileOverlayStyles.step}>
            <span style={mobileOverlayStyles.stepNumber}>3</span>
            <span>Swipe or tap to navigate slides</span>
          </div>
        </div>
        <button 
          style={mobileOverlayStyles.skipButton}
          onClick={() => setUserDismissedOverlay(true)}
        >
          Skip & View Anyway
        </button>
      </div>
    );
  }

  return (
    <div style={containerStyles.wrapper}>
      {/* Controls - hide in fullscreen on mobile for cleaner presentation */}
      {!isFullscreen && (
        <div style={containerStyles.controls}>
          <div style={containerStyles.slideCounter}>
            Slide {currentSlide + 1} / {SLIDES.length}
          </div>
          <div style={containerStyles.buttonGroup}>
            <button onClick={prevSlide} style={containerStyles.navBtn}>
              ← Previous
            </button>
            <button onClick={nextSlide} style={containerStyles.navBtn}>
              Next →
            </button>
            <button onClick={toggleFullscreen} style={containerStyles.fullscreenBtn}>
              {isFullscreen ? '⊟ Exit' : '⊞ Present'}
            </button>
          </div>
        </div>
      )}

      {/* Slide Display */}
      <div 
        style={{
          ...containerStyles.slideContainer,
          ...(isFullscreen ? containerStyles.fullscreenSlide : {}),
        }}
        onClick={nextSlide}
      >
        {SLIDES[currentSlide].content}
        
        {/* Fullscreen navigation overlay for mobile */}
        {isFullscreen && (
          <div style={{
            position: 'absolute',
            bottom: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: '12px',
            alignItems: 'center',
            background: 'rgba(0, 0, 0, 0.6)',
            padding: '12px 20px',
            borderRadius: '30px',
            backdropFilter: 'blur(10px)',
          }}>
            <button 
              onClick={(e) => { e.stopPropagation(); prevSlide(); }}
              style={{
                background: 'rgba(212, 175, 55, 0.2)',
                border: '1px solid rgba(212, 175, 55, 0.4)',
                borderRadius: '8px',
                padding: '10px 20px',
                color: '#fff',
                fontSize: '16px',
                cursor: 'pointer',
              }}
            >
              ←
            </button>
            <span style={{ color: '#888', fontSize: '14px', minWidth: '60px', textAlign: 'center' }}>
              {currentSlide + 1} / {SLIDES.length}
            </span>
            <button 
              onClick={(e) => { e.stopPropagation(); nextSlide(); }}
              style={{
                background: 'rgba(212, 175, 55, 0.2)',
                border: '1px solid rgba(212, 175, 55, 0.4)',
                borderRadius: '8px',
                padding: '10px 20px',
                color: '#fff',
                fontSize: '16px',
                cursor: 'pointer',
              }}
            >
              →
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); document.exitFullscreen?.(); }}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                borderRadius: '8px',
                padding: '10px 16px',
                color: '#888',
                fontSize: '14px',
                cursor: 'pointer',
                marginLeft: '8px',
              }}
            >
              Exit
            </button>
          </div>
        )}
      </div>

      {/* Slide Thumbnails - hide in fullscreen */}
      {!isFullscreen && (
        <div style={containerStyles.thumbnails}>
          {SLIDES.map((slide, index) => (
            <button
              key={slide.id}
              onClick={() => setCurrentSlide(index)}
              style={{
                ...containerStyles.thumbnail,
                ...(currentSlide === index ? containerStyles.thumbnailActive : {}),
              }}
            >
              {index + 1}
            </button>
          ))}
        </div>
      )}

      {/* Instructions - hide in fullscreen */}
      {!isFullscreen && (
        <p style={containerStyles.instructions}>
          Use arrow keys or click to navigate • Press "Present" for fullscreen
        </p>
      )}
    </div>
  );
}
