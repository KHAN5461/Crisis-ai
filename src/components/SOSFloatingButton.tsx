import React from 'react';
import { motion } from 'motion/react';
import { FAB } from './ui/M3Components';

interface SOSFloatingButtonProps {
  onClick: () => void;
  ariaLabel?: string;
}

export const SOSFloatingButton: React.FC<SOSFloatingButtonProps> = ({
  onClick,
  ariaLabel = 'Emergency SOS Button'
}) => {
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 40 }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
      className="fixed bottom-24 md:bottom-8 right-4 md:right-8 z-50"
    >
      <button
        onClick={onClick}
        aria-label={ariaLabel}
        className="w-16 h-16 bg-[var(--color-error)] hover:bg-[var(--color-error-container)] text-[var(--color-on-error)] rounded-full shadow-lg shadow-[var(--color-error)]/30 flex items-center justify-center transition-all hover:shadow-xl hover:shadow-[var(--color-error)]/50 active:scale-95"
      >
        <span className="text-3xl font-bold">SOS</span>
      </button>

      {/* Animated pulse ring */}
      <motion.div
        animate={{ scale: [1, 1.2], opacity: [0.5, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="absolute inset-0 rounded-full border-2 border-[var(--color-error)]"
      />
    </motion.div>
  );
};
