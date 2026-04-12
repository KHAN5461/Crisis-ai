/**
 * Accessibility (a11y) Utilities for CrisisMesh AI
 * WCAG AA Compliance - Keyboard navigation, ARIA labels, focus management
 */

/**
 * Keyboard Navigation Helpers
 */
export const KeyCode = {
  ENTER: 'Enter',
  SPACE: ' ',
  ESCAPE: 'Escape',
  ARROW_UP: 'ArrowUp',
  ARROW_DOWN: 'ArrowDown',
  ARROW_LEFT: 'ArrowLeft',
  ARROW_RIGHT: 'ArrowRight',
  TAB: 'Tab',
  HOME: 'Home',
  END: 'End',
} as const;

/**
 * Focus Management
 */
export const focusUtils = {
  /**
   * Focus on first focusable element in container
   */
  focusFirst: (container: HTMLElement | null): boolean => {
    if (!container) return false;
    const focusableElements = container.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusableElements.length > 0) {
      focusableElements[0].focus();
      return true;
    }
    return false;
  },

  /**
   * Focus on last focusable element in container
   */
  focusLast: (container: HTMLElement | null): boolean => {
    if (!container) return false;
    const focusableElements = container.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusableElements.length > 0) {
      focusableElements[focusableElements.length - 1].focus();
      return true;
    }
    return false;
  },

  /**
   * Focus on element or fallback to first focusable
   */
  focus: (element: HTMLElement | null): boolean => {
    if (!element) return false;
    element.focus();
    return true;
  },

  /**
   * Trap focus within container
   */
  trapFocus: (container: HTMLElement | null): ((e: KeyboardEvent) => void) => {
    return (event: KeyboardEvent) => {
      if (!container || event.key !== KeyCode.TAB) return;

      const focusableElements = container.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );

      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement as HTMLElement;

      if (event.shiftKey) {
        if (activeElement === firstElement) {
          lastElement.focus();
          event.preventDefault();
        }
      } else {
        if (activeElement === lastElement) {
          firstElement.focus();
          event.preventDefault();
        }
      }
    };
  },
};

/**
 * ARIA Helpers
 */
export const ariaUtils = {
  /**
   * Set aria-label with fallback
   */
  setLabel: (element: HTMLElement | null, label: string): void => {
    if (element) {
      element.setAttribute('aria-label', label);
    }
  },

  /**
   * Set aria-describedby
   */
  setDescription: (element: HTMLElement | null, descriptionId: string): void => {
    if (element) {
      element.setAttribute('aria-describedby', descriptionId);
    }
  },

  /**
   * Announce message to screen readers
   */
  announce: (message: string, priority: 'polite' | 'assertive' = 'polite'): void => {
    const announcement = document.createElement('div');
    announcement.setAttribute('role', 'status');
    announcement.setAttribute('aria-live', priority);
    announcement.className = 'sr-only';
    announcement.textContent = message;
    document.body.appendChild(announcement);
    setTimeout(() => announcement.remove(), 1000);
  },

  /**
   * Set aria-expanded state
   */
  setExpanded: (element: HTMLElement | null, expanded: boolean): void => {
    if (element) {
      element.setAttribute('aria-expanded', String(expanded));
    }
  },

  /**
   * Set aria-selected state
   */
  setSelected: (element: HTMLElement | null, selected: boolean): void => {
    if (element) {
      element.setAttribute('aria-selected', String(selected));
    }
  },

  /**
   * Set aria-disabled state
   */
  setDisabled: (element: HTMLElement | null, disabled: boolean): void => {
    if (element) {
      element.setAttribute('aria-disabled', String(disabled));
    }
  },

  /**
   * Set aria-current for active nav item
   */
  setCurrent: (element: HTMLElement | null, isCurrent: boolean): void => {
    if (element) {
      element.setAttribute('aria-current', isCurrent ? 'page' : 'false');
    }
  },

  /**
   * Set aria-modal for dialogs
   */
  setModal: (element: HTMLElement | null, isModal: boolean): void => {
    if (element) {
      element.setAttribute('aria-modal', String(isModal));
    }
  },
};

/**
 * Keyboard event handlers
 */
export const keyboardHandlers = {
  /**
   * Handle Enter/Space activation
   */
  handleActivation: (
    callback: () => void,
    allowedKeys: string[] = [KeyCode.ENTER, KeyCode.SPACE]
  ) => (event: React.KeyboardEvent) => {
    if (allowedKeys.includes(event.key)) {
      event.preventDefault();
      callback();
    }
  },

  /**
   * Handle arrow key navigation
   */
  handleArrowNavigation: (
    direction: 'horizontal' | 'vertical',
    onNavigate: (direction: 'prev' | 'next') => void
  ) => (event: React.KeyboardEvent) => {
    let shouldNavigate = false;
    let direction: 'prev' | 'next' = 'next';

    if (direction === 'vertical') {
      if (event.key === KeyCode.ARROW_UP) {
        direction = 'prev';
        shouldNavigate = true;
      } else if (event.key === KeyCode.ARROW_DOWN) {
        direction = 'next';
        shouldNavigate = true;
      }
    } else {
      if (event.key === KeyCode.ARROW_LEFT) {
        direction = 'prev';
        shouldNavigate = true;
      } else if (event.key === KeyCode.ARROW_RIGHT) {
        direction = 'next';
        shouldNavigate = true;
      }
    }

    if (shouldNavigate) {
      event.preventDefault();
      onNavigate(direction);
    }
  },

  /**
   * Handle Escape key
   */
  handleEscape: (callback: () => void) => (event: React.KeyboardEvent) => {
    if (event.key === KeyCode.ESCAPE) {
      event.preventDefault();
      callback();
    }
  },
};

/**
 * Color contrast checker
 */
export const contrastUtils = {
  /**
   * Calculate relative luminance of a color
   */
  getLuminance: (color: string): number => {
    const rgb = color.match(/\d+/g);
    if (!rgb || rgb.length < 3) return 0;

    const [r, g, b] = rgb.map((val) => {
      const v = parseInt(val) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });

    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  },

  /**
   * Calculate contrast ratio
   */
  getContrastRatio: (color1: string, color2: string): number => {
    const l1 = contrastUtils.getLuminance(color1);
    const l2 = contrastUtils.getLuminance(color2);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
  },

  /**
   * Check if colors meet WCAG AA standard (4.5:1 for normal text, 3:1 for large text)
   */
  meetsWCAGAA: (color1: string, color2: string, largeText: boolean = false): boolean => {
    const ratio = contrastUtils.getContrastRatio(color1, color2);
    return largeText ? ratio >= 3 : ratio >= 4.5;
  },
};

/**
 * Skip Link Helper - allows users to skip to main content
 */
export const skipLink = {
  createSkipLink: (targetId: string = 'main-content'): HTMLAnchorElement => {
    const link = document.createElement('a');
    link.href = `#${targetId}`;
    link.textContent = 'Skip to main content';
    link.className = 'sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[9999] focus:bg-[var(--color-primary)] focus:text-[var(--color-on-primary)] focus:px-4 focus:py-2 focus:rounded';
    return link;
  },

  /**
   * Add skip link to document
   */
  addSkipLink: (targetId: string = 'main-content'): void => {
    if (!document.querySelector('a[href="#' + targetId + '"]')) {
      document.body.insertBefore(skipLink.createSkipLink(targetId), document.body.firstChild);
    }
  },
};

/**
 * Focus visible styles for keyboard navigation
 */
export const focusVisibleStyles = `
  .focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  button:focus-visible,
  a:focus-visible,
  input:focus-visible,
  select:focus-visible,
  textarea:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }
`;

/**
 * Screen reader only text
 */
export const srOnlyClass = 'sr-only';

/**
 * Add sr-only utilities to document
 */
export const initA11yStyles = (): void => {
  if (!document.querySelector('style[data-a11y="true"]')) {
    const style = document.createElement('style');
    style.setAttribute('data-a11y', 'true');
    style.textContent = `
      .sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border-width: 0;
      }

      .sr-only-focusable:focus {
        position: static;
        width: auto;
        height: auto;
        overflow: visible;
        clip: auto;
        white-space: normal;
      }

      ${focusVisibleStyles}
    `;
    document.head.appendChild(style);
  }
};
