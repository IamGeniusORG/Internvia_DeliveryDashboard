import { useCallback, useEffect, useState } from 'react';

/**
 * Captures the browser's native `beforeinstallprompt` event so Android/Desktop
 * users can install FleetPulse directly as a standalone Web App (PWA).
 */
export const usePwaInstall = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.navigator?.standalone === true
    );
  });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleBeforeInstall = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return { supported: false, outcome: 'unavailable' };
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
      return { supported: true, outcome: choice?.outcome ?? 'dismissed' };
    } catch {
      return { supported: false, outcome: 'error' };
    }
  }, [deferredPrompt]);

  return {
    canInstallNatively: Boolean(deferredPrompt),
    isInstalled,
    promptInstall,
  };
};
