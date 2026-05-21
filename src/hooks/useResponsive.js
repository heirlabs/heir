/**
 * useResponsive Hook
 * 
 * Provides responsive breakpoint detection and utility classes for filing components.
 * Handles mobile-first responsive design patterns.
 */

import { useState, useEffect } from 'react';

// Breakpoints matching CSS variables
const BREAKPOINTS = {
  mobile: 640,
  tablet: 1024,
  desktop: 1200
};

export function useResponsive() {
  const [screenSize, setScreenSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800
  });

  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;

      setScreenSize({ width, height });
      
      setIsMobile(width < BREAKPOINTS.mobile);
      setIsTablet(width >= BREAKPOINTS.mobile && width < BREAKPOINTS.tablet);
      setIsDesktop(width >= BREAKPOINTS.tablet);
    };

    // Set initial values
    handleResize();

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const breakpoint = isMobile ? 'mobile' : isTablet ? 'tablet' : 'desktop';

  return {
    screenSize,
    isMobile,
    isTablet,
    isDesktop,
    breakpoint,
    
    // Utility functions
    getResponsiveValue: (mobileValue, tabletValue, desktopValue) => {
      if (isMobile) return mobileValue;
      if (isTablet) return tabletValue;
      return desktopValue;
    },
    
    getGridCols: (mobile = 1, tablet = 2, desktop = 3) => {
      if (isMobile) return mobile;
      if (isTablet) return tablet;
      return desktop;
    },
    
    getSpacing: (size = 'md') => {
      const spacing = {
        xs: isMobile ? '0.25rem' : '0.5rem',
        sm: isMobile ? '0.5rem' : '0.75rem',
        md: isMobile ? '1rem' : '1.5rem',
        lg: isMobile ? '1.5rem' : '2rem',
        xl: isMobile ? '2rem' : '3rem'
      };
      return spacing[size] || spacing.md;
    },
    
    getFontSize: (size = 'base') => {
      const fontSize = {
        xs: isMobile ? '0.75rem' : '0.875rem',
        sm: isMobile ? '0.875rem' : '1rem',
        base: isMobile ? '1rem' : '1.125rem',
        lg: isMobile ? '1.125rem' : '1.25rem',
        xl: isMobile ? '1.25rem' : '1.5rem',
        '2xl': isMobile ? '1.5rem' : '1.875rem'
      };
      return fontSize[size] || fontSize.base;
    },
    
    // Responsive classes
    getResponsiveClasses: (baseClass) => {
      const classes = [baseClass];
      if (isMobile) classes.push(`${baseClass}--mobile`);
      if (isTablet) classes.push(`${baseClass}--tablet`);
      if (isDesktop) classes.push(`${baseClass}--desktop`);
      return classes.join(' ');
    }
  };
}

/**
 * useMediaQuery Hook
 * 
 * Simple media query hook for component-specific breakpoints
 */
export function useMediaQuery(query) {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const media = window.matchMedia(query);
    setMatches(media.matches);

    const listener = (event) => setMatches(event.matches);
    
    // Modern browsers
    if (media.addEventListener) {
      media.addEventListener('change', listener);
      return () => media.removeEventListener('change', listener);
    } else {
      // Legacy browsers
      media.addListener(listener);
      return () => media.removeListener(listener);
    }
  }, [query]);

  return matches;
}

/**
 * useTouchDevice Hook
 * 
 * Detects if user is on a touch device for touch-friendly interactions
 */
export function useTouchDevice() {
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkTouchDevice = () => {
      setIsTouchDevice(
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        navigator.msMaxTouchPoints > 0
      );
    };

    checkTouchDevice();
    
    // Listen for touch events to detect touch capability
    const handleTouchStart = () => setIsTouchDevice(true);
    
    window.addEventListener('touchstart', handleTouchStart, { once: true, passive: true });
    
    return () => window.removeEventListener('touchstart', handleTouchStart);
  }, []);

  return isTouchDevice;
}

/**
 * Responsive utility class generator
 */
export const ResponsiveUtils = {
  // Generate responsive grid classes
  gridCols: (mobile, tablet, desktop) => {
    const classes = [];
    if (mobile) classes.push(`grid-cols-${mobile}`);
    if (tablet) classes.push(`sm:grid-cols-${tablet}`);  
    if (desktop) classes.push(`lg:grid-cols-${desktop}`);
    return classes.join(' ');
  },

  // Generate responsive spacing classes
  spacing: (property, mobile, tablet, desktop) => {
    const classes = [];
    if (mobile) classes.push(`${property}-${mobile}`);
    if (tablet) classes.push(`sm:${property}-${tablet}`);
    if (desktop) classes.push(`lg:${property}-${desktop}`);
    return classes.join(' ');
  },

  // Generate responsive text size classes  
  textSize: (mobile, tablet, desktop) => {
    const classes = [];
    if (mobile) classes.push(`text-${mobile}`);
    if (tablet) classes.push(`sm:text-${tablet}`);
    if (desktop) classes.push(`lg:text-${desktop}`);
    return classes.join(' ');
  }
};

export default useResponsive;