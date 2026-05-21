import React from 'react';
import { useTutorial } from './TutorialProvider';
import { useTheme } from '../../providers/ThemeProvider';

export default function TutorialOverlay() {
  const { 
    isOverlayVisible, 
    highlightedElement, 
    tutorialTooltip,
    endTutorial 
  } = useTutorial();
  const { theme } = useTheme();

  if (!isOverlayVisible) return null;

  const handleOverlayClick = (e) => {
    // Only close if clicking on the overlay itself, not on highlighted elements
    if (e.target === e.currentTarget) {
      endTutorial();
    }
  };

  return (
    <>
      {/* Global Tutorial Styles */}
      <style>{`
        .tutorial-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.75);
          z-index: 9998;
          pointer-events: auto;
        }
        
        .tutorial-highlight {
          position: relative !important;
          z-index: 9999 !important;
          border-radius: 8px;
          transition: all 0.3s ease;
          box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.75) !important;
        }
        
        .tutorial-pulse {
          animation: tutorial-pulse-animation 2s infinite;
        }
        
        @keyframes tutorial-pulse-animation {
          0% { 
            transform: scale(1);
            box-shadow: 0 0 0 0 var(--color-accent);
          }
          50% { 
            transform: scale(1.02);
            box-shadow: 0 0 0 10px rgba(207, 181, 59, 0.4);
          }
          100% { 
            transform: scale(1);
            box-shadow: 0 0 0 0 transparent;
          }
        }

        .tutorial-spotlight {
          position: absolute;
          border-radius: 8px;
          border: 2px solid var(--color-accent);
          background: transparent;
          pointer-events: none;
          box-shadow: 
            0 0 0 9999px rgba(0, 0, 0, 0.75),
            0 0 20px var(--color-accent),
            inset 0 0 20px rgba(207, 181, 59, 0.2);
          z-index: 9999;
          transition: all 0.3s ease;
        }

        .tutorial-spotlight.pulse {
          animation: spotlight-pulse 2s infinite;
        }

        @keyframes spotlight-pulse {
          0%, 100% { 
            box-shadow: 
              0 0 0 9999px rgba(0, 0, 0, 0.75),
              0 0 20px var(--color-accent),
              inset 0 0 20px rgba(207, 181, 59, 0.2);
          }
          50% { 
            box-shadow: 
              0 0 0 9999px rgba(0, 0, 0, 0.75),
              0 0 40px var(--color-accent),
              inset 0 0 40px rgba(207, 181, 59, 0.4);
          }
        }

        /* Ensure tutorial elements are clickable */
        .tutorial-highlight * {
          pointer-events: auto !important;
        }

        /* Tutorial tooltip styles */
        .tutorial-tooltip {
          position: fixed;
          background: linear-gradient(135deg, var(--color-bg) 0%, var(--color-bg-secondary) 100%);
          border: 1px solid var(--color-accent);
          border-radius: 12px;
          padding: 1rem;
          max-width: 320px;
          z-index: 10001;
          box-shadow: 0 10px 30px rgba(0,0,0,0.5);
          font-size: 0.9rem;
          line-height: 1.5;
          color: var(--color-text);
          transform: translateX(-50%);
          animation: tooltip-fade-in 0.3s ease;
        }

        .tutorial-tooltip::before {
          content: '';
          position: absolute;
          top: -8px;
          left: 50%;
          transform: translateX(-50%);
          border-left: 8px solid transparent;
          border-right: 8px solid transparent;
          border-bottom: 8px solid var(--color-accent);
        }

        .tutorial-tooltip::after {
          content: '';
          position: absolute;
          top: -7px;
          left: 50%;
          transform: translateX(-50%);
          border-left: 7px solid transparent;
          border-right: 7px solid transparent;
          border-bottom: 7px solid var(--color-bg);
        }

        @keyframes tooltip-fade-in {
          from { 
            opacity: 0;
            transform: translateX(-50%) translateY(10px);
          }
          to { 
            opacity: 1;
            transform: translateX(-50%) translateY(0);
          }
        }
      `}</style>

      {/* Overlay Background */}
      <div
        className="tutorial-overlay"
        onClick={handleOverlayClick}
      />

      {/* Spotlight Effect */}
      {highlightedElement && (
        <TutorialSpotlight element={highlightedElement} />
      )}

      {/* Tooltip */}
      {tutorialTooltip && (
        <div
          className="tutorial-tooltip"
          style={{
            top: tutorialTooltip.position.top,
            left: tutorialTooltip.position.left,
            ...tutorialTooltip.position
          }}
        >
          {tutorialTooltip.content}
        </div>
      )}
    </>
  );
}

function TutorialSpotlight({ element }) {
  const [position, setPosition] = React.useState({ top: 0, left: 0, width: 0, height: 0 });

  React.useEffect(() => {
    if (!element) return;

    const updatePosition = () => {
      const rect = element.getBoundingClientRect();
      setPosition({
        top: rect.top + window.scrollY - 4,
        left: rect.left + window.scrollX - 4,
        width: rect.width + 8,
        height: rect.height + 8
      });
    };

    updatePosition();

    // Update position on scroll and resize
    const handleUpdate = () => updatePosition();
    window.addEventListener('scroll', handleUpdate, true);
    window.addEventListener('resize', handleUpdate);

    // Use ResizeObserver if available for better element tracking
    let resizeObserver;
    if (window.ResizeObserver) {
      resizeObserver = new ResizeObserver(updatePosition);
      resizeObserver.observe(element);
    }

    return () => {
      window.removeEventListener('scroll', handleUpdate, true);
      window.removeEventListener('resize', handleUpdate);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, [element]);

  if (!element) return null;

  return (
    <div
      className="tutorial-spotlight"
      style={{
        top: position.top,
        left: position.left,
        width: position.width,
        height: position.height
      }}
    />
  );
}