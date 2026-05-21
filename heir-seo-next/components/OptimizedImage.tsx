'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import Image, { ImageProps } from 'next/image';

interface OptimizedImageProps extends Omit<ImageProps, 'placeholder' | 'blurDataURL'> {
  /**
   * Base64 encoded blur placeholder
   * Generate using: https://blurred.dev/ or similar tool
   */
  blurDataURL?: string;
  /**
   * Enable lazy loading (default: true)
   */
  lazy?: boolean;
  /**
   * Enable fade-in animation (default: true)
   */
  fadeIn?: boolean;
  /**
   * Critical image that should load immediately (default: false)
   */
  critical?: boolean;
  /**
   * Callback when image loads
   */
  onImageLoad?: () => void;
  /**
   * Callback when image fails to load
   */
  onImageError?: () => void;
  /**
   * Custom loading state component
   */
  loadingComponent?: React.ReactNode;
  /**
   * Custom error state component
   */
  errorComponent?: React.ReactNode;
}

/**
 * Generate a simple blur data URL for images without one
 */
const generateBlurDataURL = (width: number = 10, height: number = 10): string => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  canvas.width = width;
  canvas.height = height;
  
  if (ctx) {
    // Create a gradient blur effect
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#f3f4f6');
    gradient.addColorStop(0.5, '#e5e7eb');
    gradient.addColorStop(1, '#d1d5db');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }
  
  return canvas.toDataURL();
};

/**
 * Default blur data URL (10x10 gray gradient)
 */
const DEFAULT_BLUR_DATA_URL = `data:image/svg+xml;base64,${btoa(
  `<svg width="10" height="10" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#f3f4f6;stop-opacity:1" />
        <stop offset="50%" style="stop-color:#e5e7eb;stop-opacity:1" />
        <stop offset="100%" style="stop-color:#d1d5db;stop-opacity:1" />
      </linearGradient>
    </defs>
    <rect width="10" height="10" fill="url(#gradient)" />
  </svg>`
)}`;

/**
 * OptimizedImage Component
 * 
 * High-performance image component with:
 * - Automatic blur placeholders
 * - Lazy loading with intersection observer
 * - Fade-in animations
 * - Error handling
 * - Loading states
 * - Core Web Vitals optimization
 */
const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  blurDataURL,
  lazy = true,
  fadeIn = true,
  critical = false,
  onImageLoad,
  onImageError,
  loadingComponent,
  errorComponent,
  className = '',
  style,
  priority,
  ...props
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isInView, setIsInView] = useState(!lazy || critical);
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Use intersection observer for lazy loading
  useEffect(() => {
    if (!lazy || critical || isInView) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect();
          }
        });
      },
      {
        rootMargin: '50px 0px', // Load 50px before entering viewport
        threshold: 0.01,
      }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [lazy, critical, isInView]);

  const handleLoad = useCallback(() => {
    setIsLoaded(true);
    onImageLoad?.();
  }, [onImageLoad]);

  const handleError = useCallback(() => {
    setHasError(true);
    setIsLoaded(true); // Stop showing loading state
    onImageError?.();
  }, [onImageError]);

  const shouldUsePlaceholder = blurDataURL || !critical;
  const placeholderDataURL = blurDataURL || DEFAULT_BLUR_DATA_URL;

  const imageProps: ImageProps = {
    ...props,
    src,
    alt,
    ref: imgRef,
    onLoad: handleLoad,
    onError: handleError,
    priority: critical || priority,
    placeholder: shouldUsePlaceholder ? 'blur' : 'empty',
    ...(shouldUsePlaceholder && { blurDataURL: placeholderDataURL }),
    className: `
      ${className}
      transition-opacity duration-300 ease-in-out
      ${fadeIn && !isLoaded ? 'opacity-0' : 'opacity-100'}
      ${hasError ? 'opacity-50' : ''}
    `.trim(),
    style: {
      ...style,
      ...(fadeIn && {
        transition: 'opacity 0.3s ease-in-out',
      }),
    },
  };

  // Error state
  if (hasError && errorComponent) {
    return <div ref={containerRef}>{errorComponent}</div>;
  }

  // Default error state
  if (hasError) {
    return (
      <div 
        ref={containerRef}
        className={`${className} bg-gray-200 flex items-center justify-center`}
        style={style}
        {...props}
      >
        <svg
          className="w-8 h-8 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
      </div>
    );
  }

  // Loading state (before image enters viewport or while loading)
  if ((!isInView || !isLoaded) && loadingComponent) {
    return (
      <div ref={containerRef}>
        {loadingComponent}
        {isInView && <Image {...imageProps} />}
      </div>
    );
  }

  // Don't render image until it's in view (for lazy loading)
  if (!isInView) {
    return (
      <div 
        ref={containerRef}
        className={`${className} bg-gray-100`}
        style={style}
        {...props}
      />
    );
  }

  return (
    <div ref={containerRef}>
      <Image {...imageProps} />
    </div>
  );
};

/**
 * Hook to generate blur data URLs from image sources
 */
export const useBlurDataURL = (src: string, width: number = 10, height: number = 10) => {
  const [blurDataURL, setBlurDataURL] = useState<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      canvas.width = width;
      canvas.height = height;
      
      if (ctx) {
        ctx.filter = 'blur(10px)';
        ctx.drawImage(img, 0, 0, width, height);
        setBlurDataURL(canvas.toDataURL());
      }
    };
    
    img.src = src;
  }, [src, width, height]);

  return blurDataURL;
};

/**
 * Utility to create optimized image sizes for responsive images
 */
export const createImageSizes = (breakpoints: Record<string, number>) => {
  return Object.entries(breakpoints)
    .map(([breakpoint, width]) => {
      if (breakpoint === 'default') {
        return `${width}px`;
      }
      return `(min-width: ${breakpoint}) ${width}px`;
    })
    .join(', ');
};

/**
 * Common responsive image sizes for different use cases
 */
export const responsiveImageSizes = {
  hero: createImageSizes({
    '1200px': 1200,
    '768px': 768,
    default: 375,
  }),
  card: createImageSizes({
    '768px': 400,
    default: 300,
  }),
  thumbnail: createImageSizes({
    default: 150,
  }),
  fullWidth: '100vw',
};

export default OptimizedImage;