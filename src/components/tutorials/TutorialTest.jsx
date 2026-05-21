import React from 'react';
import { useTutorial, TUTORIAL_TYPES } from './TutorialSystem';

/**
 * Simple test component to verify tutorial system functionality
 */
export default function TutorialTest() {
  const { startTutorial, isTutorialCompleted, getTutorialStatus, resetAllTutorials } = useTutorial();

  return (
    <div style={{
      position: 'fixed',
      top: '10px',
      left: '10px',
      background: 'var(--color-bg)',
      border: '1px solid var(--color-border)',
      borderRadius: '8px',
      padding: '1rem',
      zIndex: 10003,
      fontFamily: 'monospace',
      fontSize: '12px'
    }}>
      <h4 style={{ margin: '0 0 1rem 0' }}>Tutorial System Test</h4>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <button 
          onClick={() => startTutorial(TUTORIAL_TYPES.DASHBOARD)}
          style={{ padding: '0.25rem 0.5rem', fontSize: '11px' }}
        >
          Start Dashboard Tutorial
        </button>
        <button 
          onClick={() => startTutorial(TUTORIAL_TYPES.CONTRACT_BUILDER)}
          style={{ padding: '0.25rem 0.5rem', fontSize: '11px' }}
        >
          Start Contract Builder Tutorial
        </button>
        <button 
          onClick={() => startTutorial(TUTORIAL_TYPES.WALLET_CONNECTION)}
          style={{ padding: '0.25rem 0.5rem', fontSize: '11px' }}
        >
          Start Wallet Tutorial
        </button>
        <button 
          onClick={resetAllTutorials}
          style={{ padding: '0.25rem 0.5rem', fontSize: '11px', background: 'red', color: 'white' }}
        >
          Reset All Tutorials
        </button>
        <div style={{ marginTop: '0.5rem', fontSize: '10px', opacity: 0.7 }}>
          Dashboard: {getTutorialStatus(TUTORIAL_TYPES.DASHBOARD)}<br/>
          Builder: {getTutorialStatus(TUTORIAL_TYPES.CONTRACT_BUILDER)}<br/>
          Wallet: {getTutorialStatus(TUTORIAL_TYPES.WALLET_CONNECTION)}
        </div>
      </div>
    </div>
  );
}