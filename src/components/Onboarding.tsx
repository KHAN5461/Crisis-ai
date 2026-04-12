import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Icon } from './ui/M3Components';

interface OnboardingProps {
  onComplete: () => void;
}

const steps = [
  {
    title: "Welcome to CrisisMesh AI",
    description: "A resilient, AI-powered disaster response platform designed to work even when traditional networks fail.",
    icon: "notifications_active",
    color: "from-[var(--color-primary)]",
  },
  {
    title: "Report Incidents",
    description: "Submit situation reports. Our AI automatically triages requests by priority (High, Medium, Low) for faster response.",
    icon: "warning",
    color: "from-[var(--color-error)]",
  },
  {
    title: "Real-time Coordination",
    description: "Monitor the dashboard to see active incidents and track responder assignments across the local mesh network.",
    icon: "groups",
    color: "from-[var(--color-warning)]",
  },
  {
    title: "Resolve & Recover",
    description: "Responders can resolve tickets once help is provided, keeping the network updated on the current state of recovery.",
    icon: "done_all",
    color: "from-[var(--color-success)]",
  }
];

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = React.useState(0);
  const [isMobile, setIsMobile] = React.useState(false);
  const [canSkip, setCanSkip] = React.useState(false);

  useEffect(() => {
    // Detect mobile/tablet vs desktop
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    // Allow skip after 2 seconds on desktop
    setTimeout(() => setCanSkip(true), 2000);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
    }
  };

  const handleSkip = () => {
    if (canSkip || currentStep > 0) {
      onComplete();
    }
  };

  // Mobile: Full-screen experience
  if (isMobile) {
    return (
      <div className="fixed inset-0 z-[100] bg-[var(--color-background)] overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="h-full flex flex-col items-center justify-between p-6 pt-12"
          >
            {/* Skip Button */}
            <button 
              onClick={handleSkip}
              className="self-end text-xs font-medium text-[var(--color-on-surface-variant)] opacity-60 hover:opacity-100 transition-opacity"
            >
              Skip
            </button>

            {/* Content */}
            <div className="flex-1 flex flex-col items-center justify-center max-w-sm mx-auto text-center px-4">
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring' }}
                className={`w-24 h-24 rounded-3xl bg-gradient-to-br ${steps[currentStep].color} to-[var(--color-background)] flex items-center justify-center mb-8 shadow-xl`}
              >
                <Icon name={steps[currentStep].icon} size={48} className="text-white" />
              </motion.div>

              <motion.h2 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-3xl font-bold text-[var(--color-on-surface)] mb-4"
              >
                {steps[currentStep].title}
              </motion.h2>

              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-[var(--color-on-surface-variant)] text-lg leading-relaxed mb-2"
              >
                {steps[currentStep].description}
              </motion.p>
            </div>

            {/* Navigation */}
            <div className="w-full space-y-4">
              {/* Progress Dots */}
              <div className="flex justify-center gap-2">
                {steps.map((_, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className={`h-2 rounded-full transition-all ${
                      idx === currentStep 
                        ? 'w-8 bg-[var(--color-primary)]' 
                        : 'w-2 bg-[var(--color-surface-variant)]'
                    }`}
                  />
                ))}
              </div>

              {/* Button */}
              <button 
                onClick={nextStep}
                className="w-full py-4 bg-[var(--color-primary)] text-[var(--color-on-primary)] font-semibold rounded-xl hover:shadow-lg transition-all active:scale-95"
              >
                {currentStep === steps.length - 1 ? 'Get Started' : 'Next'}
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }

  // Desktop: Bottom-right modal
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9, x: 100 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.9, x: 100 }}
      transition={{ duration: 0.3 }}
      className="fixed bottom-6 right-6 z-[100] w-96 bg-[var(--color-surface-container)] rounded-2xl shadow-xl border border-[var(--color-outline-variant)] overflow-hidden"
    >
      {/* Close Button */}
      <button 
        onClick={onComplete}
        className="absolute top-4 right-4 p-2 text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)] rounded-lg transition-colors"
        aria-label="Close onboarding"
      >
        <Icon name="close" size={20} />
      </button>

      <div className="p-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="text-center"
          >
            {/* Icon */}
            <motion.div 
              initial={{ rotate: -10, scale: 0 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ delay: 0.1 }}
              className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${steps[currentStep].color} to-[var(--color-background)] flex items-center justify-center mx-auto mb-4 shadow-lg`}
            >
              <Icon name={steps[currentStep].icon} size={32} className="text-white" />
            </motion.div>

            {/* Title */}
            <h3 className="text-xl font-bold text-[var(--color-on-surface)] mb-2">
              {steps[currentStep].title}
            </h3>

            {/* Description */}
            <p className="text-sm text-[var(--color-on-surface-variant)] leading-relaxed mb-4">
              {steps[currentStep].description}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Progress Indicator */}
        <div className="flex gap-1.5 mb-4">
          {steps.map((_, idx) => (
            <div 
              key={idx}
              className={`h-1 rounded-full transition-all ${
                idx === currentStep 
                  ? 'flex-1 bg-[var(--color-primary)]' 
                  : 'flex-1 bg-[var(--color-surface-variant)]'
              }`}
            />
          ))}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          {canSkip && (
            <button 
              onClick={handleSkip}
              className="flex-1 py-2.5 text-sm font-medium text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)] rounded-lg transition-colors"
            >
              Skip
            </button>
          )}
          <button 
            onClick={nextStep}
            className="flex-1 py-2.5 text-sm font-semibold bg-[var(--color-primary)] text-[var(--color-on-primary)] rounded-lg hover:shadow-lg transition-all active:scale-95"
          >
            {currentStep === steps.length - 1 ? 'Done' : 'Next'}
          </button>
        </div>
      </div>
    </motion.div>
  );
};
