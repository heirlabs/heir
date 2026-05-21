import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme.jsx';
import './ThemeToggle.css';

export default function ThemeToggle({ 
  size = 'medium',
  showLabel = false,
  variant = 'default',
  className = '' 
}) {
  const { theme, toggleTheme, isDark } = useTheme();

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleTheme();
    }
  };

  const sizeClasses = {
    small: 'theme-toggle--small',
    medium: 'theme-toggle--medium',
    large: 'theme-toggle--large'
  };

  const variantClasses = {
    default: 'theme-toggle--default',
    minimal: 'theme-toggle--minimal',
    outlined: 'theme-toggle--outlined'
  };

  return (
    <button
      className={`theme-toggle ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      onClick={toggleTheme}
      onKeyDown={handleKeyDown}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      aria-pressed={isDark}
      type="button"
      role="switch"
    >
      <span className="theme-toggle__icon-container">
        {/* Light mode icon */}
        <Sun 
          className={`theme-toggle__icon theme-toggle__icon--light ${!isDark ? 'theme-toggle__icon--active' : ''}`}
          size={size === 'small' ? 16 : size === 'large' ? 24 : 20}
          aria-hidden="true"
        />
        
        {/* Dark mode icon */}
        <Moon 
          className={`theme-toggle__icon theme-toggle__icon--dark ${isDark ? 'theme-toggle__icon--active' : ''}`}
          size={size === 'small' ? 16 : size === 'large' ? 24 : 20}
          aria-hidden="true"
        />
      </span>
      
      {showLabel && (
        <span className="theme-toggle__label">
          {isDark ? 'Dark' : 'Light'} mode
        </span>
      )}
      
      {/* Screen reader text */}
      <span className="sr-only">
        Currently using {theme} theme. Click to switch to {isDark ? 'light' : 'dark'} theme.
      </span>
    </button>
  );
}

// Alternative dropdown version for more complex theme selection
export function ThemeSelect({ showLabel = true, className = '' }) {
  const { theme, setTheme } = useTheme();

  const themes = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor }
  ];

  const currentTheme = themes.find(t => t.value === theme);
  const CurrentIcon = currentTheme?.icon || Sun;

  return (
    <div className={`theme-select ${className}`}>
      {showLabel && (
        <label htmlFor="theme-selector" className="theme-select__label">
          Theme
        </label>
      )}
      
      <div className="theme-select__wrapper">
        <CurrentIcon 
          className="theme-select__current-icon" 
          size={16}
          aria-hidden="true" 
        />
        
        <select
          id="theme-selector"
          className="theme-select__select"
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
          aria-label="Select color theme"
        >
          {themes.map(({ value, label, icon: Icon }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

// Compact version for minimal UI
export function ThemeToggleCompact({ className = '' }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      className={`theme-toggle-compact ${className}`}
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      type="button"
      title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
    >
      {isDark ? (
        <Sun size={18} aria-hidden="true" />
      ) : (
        <Moon size={18} aria-hidden="true" />
      )}
    </button>
  );
}