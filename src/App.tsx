import { useEffect, useState } from 'react';
import {
  Download,
  Film,
  Image as ImageIcon,
  KeyRound,
  Music,
  Share2,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { ActivationGateModal } from './components/ActivationGateModal';
import { AudioStudio } from './components/AudioStudio';
import { MobileApkHub } from './components/MobileApkHub';
import { PhotoStudio } from './components/PhotoStudio';
import { PWAInstallButton } from './components/PWAInstallButton';
import { VideoStudio, type ExportHistoryEntry } from './components/VideoStudio';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { COPY, type Lang } from './lib/i18n';
import {
  fetchLicenseStatus,
  getCachedLicense,
  getOrCreateDeviceId,
  getRemainingDays,
  saveCachedLicense,
  type ActiveLicenseInfo,
} from './lib/licenseManager';
import { shareExportedBlob } from './lib/shareHelper';
import { UI_THEMES, type UiThemeId } from './lib/themes';

type StudioTab = 'video' | 'photo' | 'audio' | 'apk';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>('video');
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem('clearframe-lang');
    return saved === 'en' || saved === 'bn' ? saved : 'bn';
  });
  const [theme, setTheme] = useState<UiThemeId>(() => {
    const saved = localStorage.getItem('clearframe-ui-theme') as UiThemeId | null;
    return UI_THEMES.some((item) => item.id === saved) && saved ? saved : 'black';
  });
  const [history, setHistory] = useState<ExportHistoryEntry[]>([]);
  const isOnline = useOnlineStatus();

  const [deviceId] = useState<string>(() => getOrCreateDeviceId());
  const [activeLicense, setActiveLicense] = useState<ActiveLicenseInfo | null>(() =>
    getCachedLicense()
  );
  const [expiredNotice, setExpiredNotice] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [showLicenseModal, setShowLicenseModal] = useState(false);

  useEffect(() => {
    localStorage.setItem('clearframe-lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('clearframe-ui-theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
    const meta = UI_THEMES.find((item) => item.id === theme);
    if (meta) {
      document.documentElement.classList.toggle('dark', !meta.isLight);
      const themeMetaTag = document.querySelector('meta[name="theme-color"]');
      if (themeMetaTag) {
        themeMetaTag.setAttribute('content', meta.metaThemeColor);
      }
    }
  }, [theme]);

  useEffect(() => {
    let active = true;
    const syncStatus = async () => {
      try {
        const res = await fetchLicenseStatus(deviceId);
        if (!active) return;
        if (res.active && res.license) {
          setActiveLicense(res.license);
          saveCachedLicense(res.license);
          setExpiredNotice(false);
        } else {
          setActiveLicense(null);
          saveCachedLicense(null);
          if (res.expired) {
            setExpiredNotice(true);
          }
        }
      } catch {
        // Offline fallback: preserve valid cached license until expiresAt elapses
        if (!active) return;
        const cached = getCachedLicense();
        if (!cached) {
          setActiveLicense(null);
        }
      }
    };
    void syncStatus();
    const timer = window.setInterval(() => {
      const cached = getCachedLicense();
      setActiveLicense((prev) => {
        if (prev && !cached) {
          setExpiredNotice(true);
          return null;
        }
        return prev;
      });
    }, 60_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [deviceId]);

  const t = COPY[lang];

  const addHistory = (entry: ExportHistoryEntry) => {
    setHistory((prev) => [entry, ...prev].slice(0, 12));
  };

  const isUnlocked = Boolean(adminToken) || (Boolean(activeLicense) && (activeLicense?.expiresAt ?? 0) > Date.now());

  const navItems: { id: StudioTab; label: string; mobileLabel: string; icon: typeof Film }[] = [
    { id: 'video', label: t.navVideo, mobileLabel: t.tabVideo, icon: Film },
    { id: 'photo', label: t.navPhoto, mobileLabel: t.tabPhoto, icon: ImageIcon },
    { id: 'audio', label: t.navAudio, mobileLabel: t.tabAudio, icon: Music },
    { id: 'apk', label: t.navApk, mobileLabel: t.tabApk, icon: Smartphone },
  ];

  if (!isUnlocked) {
    return (
      <ActivationGateModal
        t={t}
        lang={lang}
        onChangeLang={setLang}
        deviceId={deviceId}
        isModal={false}
        expiredNotice={expiredNotice}
        adminToken={adminToken}
        onSetAdminToken={setAdminToken}
        activeLicense={activeLicense}
        onActivated={(license) => {
          setActiveLicense(license);
          saveCachedLicense(license);
          setExpiredNotice(false);
        }}
      />
    );
  }

  return (
    <div
      className="min-h-screen text-[var(--text-primary)] pb-24 md:pb-12 transition-colors duration-200"
      style={{ background: 'var(--bg-canvas)' }}
    >
      {/* Strict 3-Zone Top Bar Contract */}
      <header
        className="sticky top-0 z-30 h-14 md:h-16 backdrop-blur-md border-b border-[var(--border-subtle)]"
        style={{ background: 'var(--bg-header)' }}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('video')}
            className="text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.brand}
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
                    active
                      ? 'text-[var(--accent-text)] border-[var(--accent)]'
                      : 'text-[var(--text-muted)] border-transparent hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center shrink-0">
            <PWAInstallButton
              lang={lang}
              label={t.installApp}
              installedLabel={t.installedBadge}
              onOpenApkTab={() => setActiveTab('apk')}
            />
          </div>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        {/* Studio Headline + Theme & Language Toolbar */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
          <div className="space-y-2 max-w-2xl">
            <h1
              className="font-bold tracking-tight text-[var(--text-primary)]"
              style={{ fontSize: 'clamp(1.5rem, 2.8vw, 2.25rem)', textWrap: 'balance' }}
            >
              {t.heroTitle}
            </h1>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">{t.heroSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
            {/* 5 UI Theme Options: White, Black, Green, Transparent, Light Blue */}
            <div
              role="group"
              aria-label={lang === 'bn' ? 'UI থিম নির্বাচন' : 'Select UI Theme'}
              className="flex flex-wrap items-center gap-1 p-1 rounded-xl studio-surface border"
            >
              {UI_THEMES.map((item) => {
                const active = theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTheme(item.id)}
                    className={`min-h-[36px] px-2.5 sm:px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-3 h-3 rounded-full border border-slate-400/50 shrink-0"
                      style={{ background: item.swatchColor }}
                    />
                    <span>{lang === 'bn' ? item.labelBn : item.labelEn}</span>
                  </button>
                );
              })}
            </div>

            {/* Bilingual Language Switcher: বাংলা / English */}
            <div className="flex items-center gap-1 p-1 rounded-xl studio-surface border shrink-0">
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'bn'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'en'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                English
              </button>
            </div>

            {/* Active License / Admin Access Button */}
            <button
              type="button"
              onClick={() => setShowLicenseModal(true)}
              className="min-h-[40px] px-3 rounded-xl studio-surface border border-[var(--accent-border)] text-xs font-semibold text-[var(--accent-text)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90"
            >
              {adminToken ? (
                <>
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{t.adminOwnerBadge}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    {activeLicense
                      ? `${getRemainingDays(activeLicense.expiresAt)} ${t.licenseDaysLeft}`
                      : t.licenseRenewBtn}
                  </span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Active Studio Module */}
        <section aria-live="polite">
          {activeTab === 'video' && <VideoStudio t={t} lang={lang} onAddHistory={addHistory} />}
          {activeTab === 'photo' && <PhotoStudio t={t} lang={lang} onAddHistory={addHistory} />}
          {activeTab === 'audio' && <AudioStudio t={t} lang={lang} onAddHistory={addHistory} />}
          {activeTab === 'apk' && <MobileApkHub t={t} lang={lang} />}
        </section>

        {/* Recent Session Exports */}
        {history.length > 0 && (
          <section className="rounded-2xl studio-surface border p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">{t.recentExports}</h2>
              <button
                type="button"
                onClick={() => setHistory([])}
                className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.clearHistory}</span>
              </button>
            </div>
            <div className="divide-y divide-[var(--border-subtle)]">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-sm font-medium text-[var(--text-primary)] truncate">{item.name}</div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)] font-mono-tabular">
                      <span>{item.spec}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatBytes(item.sizeBytes)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.createdAt}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {item.blob && (
                      <button
                        type="button"
                        onClick={() => void shareExportedBlob(item.blob!, item.name, item.name)}
                        className="inline-flex items-center justify-center gap-2 min-h-[38px] px-3.5 rounded-lg studio-elevated border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>{t.shareFile}</span>
                      </button>
                    )}
                    <a
                      href={item.url}
                      download={item.name}
                      className="inline-flex items-center justify-center gap-2 min-h-[38px] px-4 rounded-lg studio-elevated border border-[var(--border-subtle)] text-xs font-semibold text-[var(--accent-text)] whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t.downloadFile}</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile Studio Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe backdrop-blur-md border-t border-[var(--border-subtle)]"
        style={{ background: 'var(--bg-header)' }}
      >
        <div className="grid grid-cols-4 h-full items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-[var(--accent-text)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium whitespace-nowrap">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline Connectivity Banner */}
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-4 left-4 z-50 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-lg">
          {t.offlineText}
        </div>
      )}

      {/* License Renewal & Admin Modal */}
      {showLicenseModal && (
        <ActivationGateModal
          t={t}
          lang={lang}
          onChangeLang={setLang}
          deviceId={deviceId}
          isModal={true}
          expiredNotice={expiredNotice}
          adminToken={adminToken}
          onSetAdminToken={setAdminToken}
          activeLicense={activeLicense}
          onCloseModal={() => setShowLicenseModal(false)}
          onActivated={(license) => {
            setActiveLicense(license);
            saveCachedLicense(license);
            setExpiredNotice(false);
            setShowLicenseModal(false);
          }}
        />
      )}
    </div>
  );
}
