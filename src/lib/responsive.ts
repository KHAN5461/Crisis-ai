/**
 * Responsive Design Utilities for CrisisMesh AI
 * Mobile-first breakpoints: 640px (tablet), 1024px (desktop)
 */

/**
 * Breakpoint definitions (Tailwind-compatible)
 */
export const breakpoints = {
  xs: '0px',      // Mobile (< 640px)
  sm: '640px',    // Tablet (640px - 1023px)
  md: '768px',    // Medium (768px - 1023px)
  lg: '1024px',   // Desktop (>= 1024px)
  xl: '1280px',   // Wide desktop (>= 1280px)
  '2xl': '1536px' // Ultra-wide (>= 1536px)
} as const;

/**
 * Media query helpers
 */
export const media = {
  mobile: '@media (max-width: 639px)',
  tablet: '@media (min-width: 640px) and (max-width: 1023px)',
  desktop: '@media (min-width: 1024px)',
  wide: '@media (min-width: 1280px)',
  
  // Touch-friendly devices
  touch: '@media (hover: none) and (pointer: coarse)',
  
  // High DPI displays
  retina: '@media (-webkit-min-device-pixel-ratio: 2), (min-resolution: 192dpi)',
} as const;

/**
 * React hook for responsive breakpoints
 */
export const useResponsive = () => {
  const [screenSize, setScreenSize] = React.useState<'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'>('xs');

  React.useEffect(() => {
    const getScreenSize = () => {
      const width = window.innerWidth;
      if (width < 640) return 'xs';
      if (width < 768) return 'sm';
      if (width < 1024) return 'md';
      if (width < 1280) return 'lg';
      if (width < 1536) return 'xl';
      return '2xl';
    };

    setScreenSize(getScreenSize());

    const handleResize = () => {
      setScreenSize(getScreenSize());
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return {
    screenSize,
    isMobile: screenSize === 'xs',
    isTablet: screenSize === 'sm' || screenSize === 'md',
    isDesktop: screenSize === 'lg' || screenSize === 'xl' || screenSize === '2xl',
    isSmall: screenSize === 'xs' || screenSize === 'sm',
    isLarge: screenSize === 'xl' || screenSize === '2xl',
  };
};

/**
 * Responsive spacing scale (4px base unit)
 */
export const responsiveSpacing = {
  // Mobile spacing
  mobile: {
    xs: '4px',
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '24px',
    '2xl': '32px',
  },
  
  // Tablet spacing
  tablet: {
    xs: '6px',
    sm: '12px',
    md: '16px',
    lg: '20px',
    xl: '28px',
    '2xl': '36px',
  },
  
  // Desktop spacing
  desktop: {
    xs: '8px',
    sm: '16px',
    md: '20px',
    lg: '24px',
    xl: '32px',
    '2xl': '40px',
  },
} as const;

/**
 * Responsive typography scale
 */
export const responsiveTypography = {
  // Mobile sizes
  mobile: {
    h1: { size: '1.875rem', lineHeight: '2.25rem' },      // 30px
    h2: { size: '1.5rem', lineHeight: '1.875rem' },       // 24px
    h3: { size: '1.25rem', lineHeight: '1.625rem' },      // 20px
    h4: { size: '1.125rem', lineHeight: '1.5rem' },       // 18px
    h5: { size: '1rem', lineHeight: '1.375rem' },         // 16px
    body: { size: '0.9375rem', lineHeight: '1.375rem' },  // 15px
    caption: { size: '0.8125rem', lineHeight: '1.25rem' }, // 13px
  },
  
  // Tablet sizes
  tablet: {
    h1: { size: '2rem', lineHeight: '2.5rem' },           // 32px
    h2: { size: '1.625rem', lineHeight: '2rem' },         // 26px
    h3: { size: '1.375rem', lineHeight: '1.75rem' },      // 22px
    h4: { size: '1.1875rem', lineHeight: '1.5rem' },      // 19px
    h5: { size: '1.0625rem', lineHeight: '1.5rem' },      // 17px
    body: { size: '1rem', lineHeight: '1.5rem' },         // 16px
    caption: { size: '0.875rem', lineHeight: '1.375rem' }, // 14px
  },
  
  // Desktop sizes
  desktop: {
    h1: { size: '2.5rem', lineHeight: '3rem' },           // 40px
    h2: { size: '1.875rem', lineHeight: '2.25rem' },      // 30px
    h3: { size: '1.5rem', lineHeight: '1.875rem' },       // 24px
    h4: { size: '1.25rem', lineHeight: '1.625rem' },      // 20px
    h5: { size: '1.125rem', lineHeight: '1.5rem' },       // 18px
    body: { size: '1rem', lineHeight: '1.5rem' },         // 16px
    caption: { size: '0.875rem', lineHeight: '1.375rem' }, // 14px
  },
} as const;

/**
 * Responsive grid configurations
 */
export const responsiveGrid = {
  dashboard: {
    mobile: 'grid-cols-1',
    tablet: 'grid-cols-2',
    desktop: 'grid-cols-3',
  },
  
  cards: {
    mobile: 'grid-cols-1',
    tablet: 'grid-cols-2',
    desktop: 'grid-cols-4',
  },
  
  twoCol: {
    mobile: 'grid-cols-1',
    tablet: 'grid-cols-1',
    desktop: 'grid-cols-2',
  },
  
  threeCol: {
    mobile: 'grid-cols-1',
    tablet: 'grid-cols-2',
    desktop: 'grid-cols-3',
  },
} as const;

/**
 * Container queries support (future-proof)
 */
export const containerQueries = {
  small: '@container (max-width: 400px)',
  medium: '@container (min-width: 400px) and (max-width: 700px)',
  large: '@container (min-width: 700px)',
} as const;

/**
 * Safe area insets for notched devices
 */
export const safeArea = {
  mobile: {
    top: 'max(0.5rem, env(safe-area-inset-top))',
    right: 'max(0.5rem, env(safe-area-inset-right))',
    bottom: 'max(0.5rem, env(safe-area-inset-bottom))',
    left: 'max(0.5rem, env(safe-area-inset-left))',
  },
} as const;

/**
 * Touch target sizing (minimum 44x44px for accessibility)
 */
export const touchTargets = {
  small: '44px',    // Minimum touch target
  medium: '48px',   // Default
  large: '56px',    // Large touch target
} as const;

/**
 * CSS utility for responsive containers
 */
export const responsiveContainerStyles = `
  @supports (container-type: inline-size) {
    .responsive-container {
      container-type: inline-size;
    }
  }
`;

// Add React import for useResponsive hook
import React from 'react';
