'use client';

import React, { useState, useEffect } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export default function InstallAlertModal() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showAlert, setShowAlert] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // 1. දැනටමත් App එක install කරගෙන නම් alert එක පෙන්නන්න එපා
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone;
    if (isStandalone) return;

    // 2. මේ session එකේදී දැනටමත් "පසුව" ඔබලා close කළා නම් ආපහු පෙන්නන්න එපා
    if (sessionStorage.getItem('hideInstallAlert') === 'true') return;

    // 3. iPhone (iOS) device එකක්ද කියලා check කිරීම
    const userAgent = window.navigator.userAgent.toLowerCase();
    const ios = /iphone|ipad|ipod/.test(userAgent);
    if (ios) {
      setIsIOS(true);
      setShowAlert(true);
    }

    // 4. Android / Chrome install event එක අල්ලගැනීම
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowAlert(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowAlert(false);
    }
    setDeferredPrompt(null);
  };

  const handleClose = () => {
    sessionStorage.setItem('hideInstallAlert', 'true');
    setShowAlert(false);
  };

  if (!showAlert) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-800 p-6 text-center shadow-2xl border border-slate-200 dark:border-slate-700">
        <h3 className="mb-2 text-xl font-bold text-slate-900 dark:text-white">
          📲 GanithaMithura App එක Install කරගන්න!
        </h3>

        {isIOS ? (
          <p className="mb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            ඔයාගේ iPhone එකට මේ App එක දාගන්න, පහළ තියෙන <b>Share (📤)</b> button එක ඔබලා{' '}
            <b>"Add to Home Screen"</b> තෝරන්න.
          </p>
        ) : (
          <p className="mb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            ඉක්මනින් සහ ලේසියෙන් ගණන් හදන්න දැන්ම ඔයාගේ Phone එකට App එක install කරගන්න.
          </p>
        )}

        <div className="flex gap-3">
          <button
            onClick={handleClose}
            className="flex-1 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-700 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 transition"
          >
            පසුව
          </button>

          {!isIOS && (
            <button
              onClick={handleInstallClick}
              className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-md transition"
            >
              Install App
            </button>
          )}
        </div>
      </div>
    </div>
  );
}