import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Signal, ShieldAlert, Users, CheckCircle2, ChevronRight, X } from 'lucide-react';

interface OnboardingProps {
  onComplete: () => void;
}

const steps = [
  {
    title: "Welcome to CrisisMesh AI",
    description: "A resilient, AI-powered disaster response platform designed to work even when traditional networks fail.",
    icon: Signal,
    color: "text-blue-600",
    bg: "bg-blue-50"
  },
  {
    title: "Report Incidents",
    description: "Submit situation reports. Our AI automatically triages requests by priority (High, Medium, Low) for faster response.",
    icon: ShieldAlert,
    color: "text-red-600",
    bg: "bg-red-50"
  },
  {
    title: "Real-time Coordination",
    description: "Monitor the dashboard to see active incidents and track responder assignments across the local mesh network.",
    icon: Users,
    color: "text-amber-600",
    bg: "bg-amber-50"
  },
  {
    title: "Resolve & Recover",
    description: "Responders can resolve tickets once help is provided, keeping the network updated on the current state of recovery.",
    icon: CheckCircle2,
    color: "text-emerald-600",
    bg: "bg-emerald-50"
  }
];

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = React.useState(0);

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="max-w-lg w-full glass-panel rounded-3xl shadow-2xl overflow-hidden relative"
      >
        <button 
          onClick={onComplete}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 transition-colors"
        >
          <X size={20} />
        </button>

        <div className="p-8 sm:p-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="text-center"
            >
              <div className={`w-20 h-20 ${steps[currentStep].bg} rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-sm border border-slate-100/50`}>
                {React.createElement(steps[currentStep].icon, { 
                  size: 40, 
                  className: steps[currentStep].color 
                })}
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-4">{steps[currentStep].title}</h2>
              <p className="text-slate-600 leading-relaxed mb-8 font-medium">
                {steps[currentStep].description}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between mt-4">
            <div className="flex gap-1.5">
              {steps.map((_, idx) => (
                <div 
                  key={idx}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === currentStep ? 'w-8 bg-blue-600' : 'w-2 bg-slate-200'
                  }`}
                />
              ))}
            </div>
            <button 
              onClick={nextStep}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-blue-600/20"
            >
              {currentStep === steps.length - 1 ? 'Get Started' : 'Next'}
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
