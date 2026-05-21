import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext({});

// Get initial theme from localStorage or default to light
const getInitialTheme = () => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('heir-theme');
    if (saved && ['light', 'dark', 'system'].includes(saved)) {
      return saved;
    }
  }
  // Default to light theme instead of checking system preference
  return 'light';
};

// Get effective theme (resolving system preference)
const getEffectiveTheme = (theme) => {
  if (theme === 'system') {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  }
  return theme;
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(getInitialTheme);
  const [effectiveTheme, setEffectiveTheme] = useState(() => getEffectiveTheme(getInitialTheme()));

  // Update effective theme when theme changes or system preference changes
  useEffect(() => {
    const updateEffectiveTheme = () => {
      const effective = getEffectiveTheme(theme);
      setEffectiveTheme(effective);
      
      // Apply to document
      const root = document.documentElement;
      root.setAttribute('data-theme', effective);
      
      // Store in localStorage
      localStorage.setItem('heir-theme', theme);
    };

    updateEffectiveTheme();

    // Listen for system preference changes when theme is 'system'
    if (theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      mediaQuery.addEventListener('change', updateEffectiveTheme);
      
      return () => {
        mediaQuery.removeEventListener('change', updateEffectiveTheme);
      };
    }
  }, [theme]);

  // Apply theme to document on mount and ensure light theme default
  useEffect(() => {
    const root = document.documentElement;
    
    // If no saved preference, ensure we default to light theme
    if (!localStorage.getItem('heir-theme')) {
      root.setAttribute('data-theme', 'light');
      setEffectiveTheme('light');
    } else {
      root.setAttribute('data-theme', effectiveTheme);
    }
    
    // Add transition class to prevent flash
    root.classList.add('theme-transitioning');
    setTimeout(() => {
      root.classList.remove('theme-transitioning');
    }, 100);
  }, []);

  const toggleTheme = () => {
    setTheme(current => current === 'light' ? 'dark' : 'light');
  };

  const value = {
    theme,
    effectiveTheme,
    setTheme,
    toggleTheme,
    isDark: effectiveTheme === 'dark',
    isLight: effectiveTheme === 'light'
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export default useTheme;