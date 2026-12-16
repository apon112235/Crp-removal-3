import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { Lang } from '../lib/i18n';

interface Props {
  lang: Lang;
  label: string;
  installedLabel: string;
  onOpenApkTab?: () => void;
}

export const PWAInstallButton: React.FC<Props> = ({
  lang,
  label,
  installedLabel,
  onOpenApkTab,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <span className="text-xs font-medium text-[var(--accent-text)] whitespace-nowrap shrink-0">
        {installedLabel}
      </span>
    );
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    if (onOpenApkTab && !isIOS) {
      onOpenApkTab();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl studio-surface border p-6 text-[var(--text-primary)] shadow-2xl">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-[var(--accent-text)] shrink-0" />
                <h3 className="text-base font-semibold">
                  {isIOS
                    ? lang === 'bn'
                      ? 'iPhone / iPad-এ ইনস্টল করুন'
                      : 'Install on iPhone / iPad'
                    : lang === 'bn'
                      ? 'Android ফোনে ইনস্টল করুন'
                      : 'Install on Android'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] studio-elevated"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-sm text-[var(--text-secondary)] leading-relaxed">
              {isIOS ? (
                <>
                  <p>
                    {lang === 'bn'
                      ? '১. Safari ব্রাউজারের নিচে Share বাটনে ট্যাপ করুন।'
                      : '1. Tap the Share button in the Safari toolbar.'}
                  </p>
                  <p>
                    {lang === 'bn'
                      ? '২. নিচে স্ক্রল করে "Add to Home Screen" সিলেক্ট করুন।'
                      : '2. Scroll down and tap "Add to Home Screen".'}
                  </p>
                </>
              ) : (
                <>
                  <p>
                    {lang === 'bn'
                      ? '১. Chrome মেনু (⋮) থেকে "Install app" বা "Add to Home screen" সিলেক্ট করুন।'
                      : '1. Open Chrome menu (⋮) and tap "Install app" or "Add to Home screen".'}
                  </p>
                  <p>
                    {lang === 'bn'
                      ? '২. এটি ফোনের হোম স্ক্রিনে একটি পূর্ণাঙ্গ অ্যাপ হিসেবে যুক্ত হবে।'
                      : '2. It launches full-screen directly from your home screen.'}
                  </p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl studio-elevated text-sm font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {lang === 'bn' ? 'বুঝেছি' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
