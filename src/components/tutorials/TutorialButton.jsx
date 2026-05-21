import React from 'react';
import { HelpCircle } from 'lucide-react';
import { useTutorial } from './TutorialProvider';

/**
 * TutorialButton - A floating help button that triggers tutorials
 */
export default function TutorialButton({ 
  tutorialType, 
  step = 0,
  position = 'bottom-right',
  size = 'small',
  tooltip = 'Get help with this feature',
  style = {}
}) {
  const { startTutorial } = useTutorial();

  const handleClick = () => {
    startTutorial(tutorialType, step);
  };

  const getPositionStyles = () => {
    const baseStyles = {
      position: 'fixed',
      zIndex: 1000,
    };

    switch (position) {
      case 'top-right':
        return { ...baseStyles, top: '2rem', right: '2rem' };
      case 'top-left':
        return { ...baseStyles, top: '2rem', left: '2rem' };
      case 'bottom-left':
        return { ...baseStyles, bottom: '2rem', left: '2rem' };
      case 'bottom-right':
      default:
        return { ...baseStyles, bottom: '2rem', right: '2rem' };
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'large':
        return { width: '60px', height: '60px' };
      case 'medium':
        return { width: '48px', height: '48px' };
      case 'small':
      default:
        return { width: '40px', height: '40px' };
    }
  };

  return (
    <button
      onClick={handleClick}
      title={tooltip}
      style={{
        ...getPositionStyles(),
        ...getSizeStyles(),
        background: 'linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-strong) 100%)',
        border: '2px solid var(--color-bg)',
        borderRadius: '50%',
        color: 'var(--color-bg)',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
        transition: 'all 0.3s ease',
        animation: 'tutorial-button-pulse 2s infinite',
        ...style
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'scale(1.1)';
        e.currentTarget.style.boxShadow = '0 6px 30px rgba(0,0,0,0.3)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'scale(1)';
        e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.2)';
      }}
    >
      <HelpCircle size={size === 'large' ? 28 : size === 'medium' ? 20 : 16} />
      
      <style>{`
        @keyframes tutorial-button-pulse {
          0%, 100% { 
            box-shadow: 0 4px 20px rgba(0,0,0,0.2), 0 0 0 0 rgba(207, 181, 59, 0.5);
          }
          50% { 
            box-shadow: 0 4px 20px rgba(0,0,0,0.2), 0 0 0 10px rgba(207, 181, 59, 0);
          }
        }
      `}</style>
    </button>
  );
}

/**
 * InlineTutorialButton - A smaller button for inline help
 */
export function InlineTutorialButton({ 
  tutorialType, 
  step = 0,
  className = '',
  children 
}) {
  const { startTutorial } = useTutorial();

  const handleClick = (e) => {
    e.preventDefault();
    startTutorial(tutorialType, step);
  };

  return (
    <button
      onClick={handleClick}
      className={`inline-tutorial-button ${className}`}
      style={{
        background: 'transparent',
        border: '1px solid var(--color-border)',
        borderRadius: '6px',
        padding: '0.25rem 0.5rem',
        color: 'var(--color-text-subtle)',
        cursor: 'pointer',
        fontSize: '0.8rem',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.25rem',
        transition: 'all 0.2s ease'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = 'var(--color-surface)';
        e.currentTarget.style.color = 'var(--color-text)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'transparent';
        e.currentTarget.style.color = 'var(--color-text-subtle)';
      }}
    >
      <HelpCircle size={12} />
      {children || 'Help'}
    </button>
  );
}