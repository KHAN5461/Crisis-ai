/**
 * Install Prompt Component for PWA
 */

import React, { useState, useEffect } from 'react';
import { Icon, Button } from './ui/M3Components';

interface BeforeInstallPromptEvent extends Event {
  prompt(): void;
  userChoice: Promise<{ outcome: string }>;
}

interface InstallPromptProps {
  onDismiss?: () => void;
}

export const InstallPrompt: React.FC<InstallPromptProps> = ({ onDismiss }) => {
  const [show, setShow] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: BeforeInstallPromptEvent) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShow(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Hide prompt if app is already installed
    window.addEventListener('appinstalled', () => {
      setShow(false);
      setDeferredPrompt(null);
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    console.log(`[CrisisMesh PWA] Install ${outcome}`);
    
    setDeferredPrompt(null);
    setShow(false);
  };

  const handleDismiss = () => {
    setShow(false);
    onDismiss?.();
  };

  if (!show || !deferredPrompt) return null;

  return (
    <div className="fixed bottom-6 left-4 right-4 max-w-sm mx-auto z-40 bg-[var(--color-surface)] rounded-2xl shadow-2xl border border-[var(--color-outline)] p-4 animate-in slide-in-from-bottom-4 duration-300">
      <div className="flex items-start gap-4">
        <Icon name="download" size={24} className="text-[var(--color-primary)] flex-shrink-0 mt-1" />
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-[var(--color-on-surface)] mb-1">
            Install CrisisMesh
          </h3>
          <p className="text-sm text-[var(--color-on-surface-variant)] mb-4">
            Install the app for faster access and offline functionality
          </p>
          <div className="flex gap-2">
            <Button
              variant="filled"
              size="small"
              onClick={handleInstall}
            >
              Install
            </Button>
            <Button
              variant="text"
              size="small"
              onClick={handleDismiss}
            >
              Not now
            </Button>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="p-1 hover:bg-[var(--color-surface-variant)] rounded-lg transition-colors flex-shrink-0"
        >
          <Icon name="close" size={20} className="text-[var(--color-on-surface-variant)]" />
        </button>
      </div>
    </div>
  );
};

export default InstallPrompt;
