import React from 'react';
import { ChevronLeft } from 'lucide-react';

/**
 * Reusable back navigation component for dashboard sections
 * @param {Function} onBackToDashboard - Handler function to return to dashboard
 * @param {Function} fallbackNavigate - Fallback navigation function if onBackToDashboard not provided
 * @param {string} label - Custom label for the back button (default: "Back to Dashboard")
 * @param {string} section - Section name to preserve when navigating back
 */
const BackToDashboard = ({ 
  onBackToDashboard, 
  fallbackNavigate, 
  label = "Back to Dashboard",
  section = null,
  style = {}
}) => {
  const handleClick = () => {
    if (onBackToDashboard) {
      onBackToDashboard();
    } else if (fallbackNavigate) {
      fallbackNavigate(section ? `/dashboard?section=${section}` : '/dashboard');
    } else {
      console.warn('BackToDashboard: No navigation handler provided');
    }
  };

  return (
    <button
      onClick={handleClick}
      style={{
        background: 'none',
        border: 'none',
        color: 'var(--color-text-subtle)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        fontSize: '0.9rem',
        cursor: 'pointer',
        marginBottom: '1rem',
        padding: '0.5rem 0',
        transition: 'color 0.2s ease',
        ...style
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.color = 'var(--color-text)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.color = 'var(--color-text-subtle)';
      }}
    >
      <ChevronLeft size={16} />
      {label}
    </button>
  );
};

export default BackToDashboard;