import { useState, useEffect } from 'react';

/**
 * Hook for detecting mobile viewport and responsive breakpoints
 * @returns {{ isMobile: boolean, isTablet: boolean, isDesktop: boolean, width: number }}
 */
export function useMobileDetect() {
  const [viewport, setViewport] = useState(() => {
    // Server-side safe default
    if (typeof window === 'undefined') {
      return { width: 1024, isMobile: false, isTablet: false, isDesktop: true };
    }
    const width = window.innerWidth;
    return {
      width,
      isMobile: width < 768,
      isTablet: width >= 768 && width < 1024,
      isDesktop: width >= 1024,
    };
  });

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      setViewport({
        width,
        isMobile: width < 768,
        isTablet: width >= 768 && width < 1024,
        isDesktop: width >= 1024,
      });
    };

    // Set initial value
    handleResize();

    // Add listener with passive option for better scroll performance
    window.addEventListener('resize', handleResize, { passive: true });

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return viewport;
}

export default useMobileDetect;
