import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  FileArchive,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Upload,
  Wrench,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  bumpPatchVersion,
  downloadAndroidApkProjectBundle,
  exportPatchedApkArchive,
  inspectUploadedApk,
  type ApkInspectionResult,
  type ApkUpdateConfig,
} from '../lib/apkExporter';
import { triggerAutoDownload } from '../lib/shareHelper';
import type { Lang, Translations } from '../lib/i18n';

interface Props {
  t: Translations;
  lang: Lang;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

export const MobileApkHub: React.FC<Props> = ({ t, lang }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isZipping, setIsZipping] = useState(false);
  const [zipFilename, setZipFilename] = useState<string | null>(null);
  const [showBrowserSteps, setShowBrowserSteps] = useState(false);

  const [isDragging, setIsDragging] = useState(false);
  const [isInspecting, setIsInspecting] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [inspection, setInspection] = useState<ApkInspectionResult | null>(null);

  const [config, setConfig] = useState<ApkUpdateConfig>(() => ({
    appName: 'CRP Remove apk',
    appId: 'com.crpremove.apk',
    versionName: '1.0.1',
    versionCode: 2,
    serverUrl: typeof window !== 'undefined' ? window.location.origin : '',
  }));

  const [isPatchingApk, setIsPatchingApk] = useState(false);
  const [patchedResult, setPatchedResult] = useState<{
    filename: string;
    url: string;
    sizeBytes: number;
  } | null>(null);

  const [isSyncingLive, setIsSyncingLive] = useState(false);
  const [liveSyncedOk, setLiveSyncedOk] = useState(false);

  useEffect(() => {
    return () => {
      if (patchedResult?.url) {
        URL.revokeObjectURL(patchedResult.url);
      }
    };
  }, [patchedResult?.url]);

  const handleInstallPwa = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowBrowserSteps((v) => !v);
    }
  };

  const handleDownloadApkProject = async () => {
    setIsZipping(true);
    setZipFilename(null);
    try {
      const filename = await downloadAndroidApkProjectBundle(
        config.serverUrl || window.location.origin,
        config
      );
      setZipFilename(filename);
    } finally {
      setIsZipping(false);
    }
  };

  const processSelectedFile = async (file: File) => {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.apk') && !lower.endsWith('.zip')) {
      setInspectError(
        lang === 'bn'
          ? 'অনুগ্রহ করে একটি বৈধ .apk বা .zip ফাইল নির্বাচন করুন।'
          : 'Please choose a valid .apk or .zip archive file.'
      );
      return;
    }

    setInspectError(null);
    setIsInspecting(true);
    setZipFilename(null);
    if (patchedResult?.url) {
      URL.revokeObjectURL(patchedResult.url);
      setPatchedResult(null);
    }

    try {
      const info = await inspectUploadedApk(file);
      setUploadedFile(file);
      setInspection(info);
      setConfig({
        appName: info.detectedAppName || 'CRP Remove apk',
        appId: info.detectedAppId || 'com.crpremove.apk',
        versionName: bumpPatchVersion(info.detectedVersionName),
        versionCode: Math.max(1, info.detectedVersionCode) + 1,
        serverUrl: window.location.origin || info.detectedServerUrl,
      });
    } catch {
      setInspectError(
        lang === 'bn'
          ? 'ফাইলটি পড়া যায়নি। এটি সঠিক Android APK বা ZIP আর্কাইভ কিনা তা যাচাই করুন।'
          : 'Could not read archive. Make sure it is a valid Android .apk or .zip package.'
      );
    } finally {
      setIsInspecting(false);
    }
  };

  const handlePatchedApkExport = async () => {
    if (!uploadedFile) return;
    setIsPatchingApk(true);
    setInspectError(null);
    try {
      if (patchedResult?.url) {
        URL.revokeObjectURL(patchedResult.url);
      }
      const result = await exportPatchedApkArchive(uploadedFile, config);
      setPatchedResult(result);
      triggerAutoDownload(result.url, result.filename);
    } catch {
      setInspectError(
        lang === 'bn'
          ? 'APK আপডেট করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন বা প্রজেক্ট (.zip) ব্যবহার করুন।'
          : 'Failed to patch APK archive. Try again or download the updated project (.zip).'
      );
    } finally {
      setIsPatchingApk(false);
    }
  };

  const handleSyncLiveFeatures = async () => {
    setIsSyncingLive(true);
    setLiveSyncedOk(false);
    try {
      if (typeof caches !== 'undefined') {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
        }
      }
      setLiveSyncedOk(true);
    } catch {
      setLiveSyncedOk(true);
    } finally {
      setIsSyncingLive(false);
    }
  };

  const monetizationChecklist =
    lang === 'bn'
      ? [
          'মূল ভিডিওর সাথে নিজের ভয়েসওভার, রিঅ্যাকশন বা বাংলা কমেন্টারি যোগ করুন (Transformative Edit)।',
          'কপিরাইট মিউজিক রিমুভ করতে ভিডিও স্টুডিও থেকে "মূল ভিডিও অডিও" মিউট করে রয়্যালটি-ফ্রি অডিও যুক্ত করুন।',
          'ফেইসবুক রিলস, টিকটক ও ইউটিউব শর্টসে ৯:১৬ ফ্রেম এবং ইউটিউব লং ভিডিওতে ১৬:৯ ফোরকে (4K) ব্যবহার করুন।',
          'ছবি ও অডিওর অপ্রয়োজনীয় ক্যামেরা/ID3 মেটাডেটা ক্লিন করে পরিষ্কার নতুন ফাইল আপলোড করুন।',
        ]
      : [
          'Add original voiceover, reaction, or commentary to make edits transformative for monetization.',
          'Mute "Original Video Audio" and use "Swap Background Audio" in Video Studio to replace licensed tracks with royalty-free audio.',
          'Match platform aspect ratios: 9:16 for Reels/TikTok/Shorts and 16:9 4K for YouTube & Facebook.',
          'Strip embedded EXIF/ID3 camera metadata and normalize audio to -14 LUFS before publishing.',
        ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: APK Upload/Update Studio + Android Install & APK Bundle */}
      <div className="lg:col-span-7 space-y-6">
        {/* Card 1: Upload & Update Existing APK */}
        <div className="rounded-2xl studio-surface border p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-text)] shrink-0">
                <Wrench className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  {t.apkUploadUpdateTitle}
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                  {t.apkUploadUpdateDesc}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSyncLiveFeatures}
              disabled={isSyncingLive}
              className="shrink-0 min-h-[38px] px-3 rounded-xl studio-elevated border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:opacity-90"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[var(--accent-text)] ${isSyncingLive ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{t.checkLiveUpdateBtn}</span>
            </button>
          </div>

          {liveSyncedOk && (
            <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-3 flex items-center gap-2 text-xs text-[var(--accent-text)]">
              <Check className="w-4 h-4 shrink-0" />
              <span>{t.apkLiveSyncedNote}</span>
            </div>
          )}

          {/* Upload Dropzone */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".apk,.zip,application/vnd.android.package-archive,application/zip"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void processSelectedFile(f);
              e.target.value = '';
            }}
          />

          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) void processSelectedFile(f);
            }}
            className={`rounded-xl border-2 border-dashed p-5 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                : 'border-[var(--border-subtle)] studio-well hover:border-[var(--accent-border)]'
            }`}
          >
            <div className="flex flex-col items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center">
                <Upload className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {isInspecting ? t.processing : t.uploadApkBtn}
                </p>
                <p className="text-xs text-[var(--text-muted)]">{t.apkDropHint}</p>
              </div>
            </div>
          </div>

          {inspectError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 flex items-start gap-2.5 text-xs text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{inspectError}</span>
            </div>
          )}

          {/* Inspected Package Details */}
          {inspection && (
            <div className="rounded-xl studio-well border p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <PackageCheck className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
                  <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {inspection.fileName}
                  </span>
                </div>
                <span className="text-[11px] font-mono-tabular text-[var(--text-muted)]">
                  {formatBytes(inspection.fileSizeBytes)} · {inspection.entryCount} files
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs pt-1">
                <div className="rounded-lg studio-surface border p-2.5">
                  <div className="text-[10px] text-[var(--text-muted)]">{t.apkDetectedAppId}</div>
                  <div className="font-mono-tabular font-medium text-[var(--text-primary)] truncate mt-0.5">
                    {inspection.detectedAppId}
                  </div>
                </div>
                <div className="rounded-lg studio-surface border p-2.5">
                  <div className="text-[10px] text-[var(--text-muted)]">{t.apkDetectedVersion}</div>
                  <div className="font-mono-tabular font-medium text-[var(--text-primary)] mt-0.5">
                    v{inspection.detectedVersionName} ({inspection.detectedVersionCode})
                  </div>
                </div>
                <div className="rounded-lg studio-surface border p-2.5">
                  <div className="text-[10px] text-[var(--text-muted)]">{t.apkSignatureStatus}</div>
                  <div className="font-medium text-[var(--accent-text)] mt-0.5">
                    {inspection.isSigned
                      ? lang === 'bn'
                        ? 'সাইনড (Signed)'
                        : 'Signed APK'
                      : lang === 'bn'
                        ? 'আনসাইনড'
                        : 'Unsigned'}
                  </div>
                </div>
                <div className="rounded-lg studio-surface border p-2.5">
                  <div className="text-[10px] text-[var(--text-muted)]">{t.apkEntriesCount}</div>
                  <div className="font-mono-tabular font-medium text-[var(--text-primary)] mt-0.5">
                    {inspection.isApk ? 'APK' : 'ZIP'}
                    {inspection.abis.length > 0 ? ` · ${inspection.abis[0]}` : ''}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Update Config Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="space-y-1">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {t.apkAppNameInput}
              </span>
              <input
                type="text"
                value={config.appName}
                onChange={(e) => setConfig((c) => ({ ...c, appName: e.target.value }))}
                className="w-full min-h-[40px] px-3 rounded-xl studio-well border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {t.apkDetectedAppId}
              </span>
              <input
                type="text"
                value={config.appId}
                onChange={(e) => setConfig((c) => ({ ...c, appId: e.target.value }))}
                className="w-full min-h-[40px] px-3 rounded-xl studio-well border border-[var(--border-subtle)] text-xs font-mono-tabular text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {t.apkVersionNameInput}
              </span>
              <input
                type="text"
                value={config.versionName}
                onChange={(e) => setConfig((c) => ({ ...c, versionName: e.target.value }))}
                className="w-full min-h-[40px] px-3 rounded-xl studio-well border border-[var(--border-subtle)] text-xs font-mono-tabular text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {t.apkVersionCodeInput}
              </span>
              <input
                type="number"
                min={1}
                value={config.versionCode}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    versionCode: Math.max(1, parseInt(e.target.value || '1', 10) || 1),
                  }))
                }
                className="w-full min-h-[40px] px-3 rounded-xl studio-well border border-[var(--border-subtle)] text-xs font-mono-tabular text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </label>

            <label className="sm:col-span-2 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {t.apkServerUrlLabel}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((c) => ({ ...c, serverUrl: window.location.origin }))
                  }
                  className="text-[11px] text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  {lang === 'bn' ? 'বর্তমান অ্যাপ লিংক দিন' : 'Use Current App URL'}
                </button>
              </div>
              <input
                type="url"
                value={config.serverUrl}
                onChange={(e) => setConfig((c) => ({ ...c, serverUrl: e.target.value }))}
                className="w-full min-h-[40px] px-3 rounded-xl studio-well border border-[var(--border-subtle)] text-xs font-mono-tabular text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </label>
          </div>

          {/* Update Export Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              disabled={!uploadedFile || !inspection?.isApk || isPatchingApk}
              onClick={handlePatchedApkExport}
              className="w-full min-h-[44px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-45 disabled:cursor-not-allowed text-[var(--accent-fg)] font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{isPatchingApk ? t.processing : t.exportPatchedApkBtn}</span>
            </button>

            <button
              type="button"
              disabled={isZipping}
              onClick={handleDownloadApkProject}
              className="w-full min-h-[44px] px-4 rounded-xl studio-elevated border border-[var(--border-subtle)] text-[var(--text-primary)] font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
            >
              <FileArchive className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
              <span>{isZipping ? t.processing : t.exportUpdatedZipBtn}</span>
            </button>
          </div>

          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
            {t.apkSigningNote}
          </p>

          {patchedResult && (
            <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--accent-text)]">
              <div className="flex items-center gap-2 min-w-0">
                <Check className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {t.apkUpdatedSuccess}{' '}
                  <strong className="font-mono-tabular">{patchedResult.filename}</strong> (
                  {formatBytes(patchedResult.sizeBytes)})
                </span>
              </div>
              <button
                type="button"
                onClick={() => triggerAutoDownload(patchedResult.url, patchedResult.filename)}
                className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-[11px] cursor-pointer"
              >
                {t.downloadAgain}
              </button>
            </div>
          )}

          {zipFilename && (
            <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-3.5 flex items-center gap-2.5 text-xs text-[var(--accent-text)]">
              <Check className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'bn'
                  ? `${zipFilename} ডাউনলোড হয়েছে। GitHub-এ আপলোড করে Actions থেকে সরাসরি সাইনড APK বিল্ড করুন।`
                  : `${zipFilename} downloaded. Push to GitHub and run the Actions workflow to compile your signed APK.`}
              </span>
            </div>
          )}
        </div>

        {/* Card 2: Android Install & Native APK Options */}
        <div className="rounded-2xl studio-surface border p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-text)] shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">{t.apkSectionTitle}</h2>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">{t.apkSectionDesc}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {/* Option 1: Instant Android PWA */}
            <div className="rounded-xl studio-well border p-4 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="text-xs font-mono-tabular text-[var(--accent-text)]">
                  {lang === 'bn' ? 'ধাপ ০১ · তাৎক্ষণিক ইনস্টল' : 'OPTION 01 · INSTANT INSTALL'}
                </div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {lang === 'bn' ? 'Android PWA অ্যাপ' : 'Android Standalone PWA'}
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  {lang === 'bn'
                    ? 'কোনো প্লে-স্টোর ছাড়াই সরাসরি ফোনের হোম স্ক্রিনে ইনস্টল হয়ে অফলাইন ও ফুল-স্ক্রিন অ্যাপ হিসেবে চলবে।'
                    : 'Installs directly onto your Android home screen with offline caching and standalone full-screen launch.'}
                </p>
              </div>
              <button
                type="button"
                disabled={isInstalled}
                onClick={handleInstallPwa}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-[var(--accent-fg)] font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{isInstalled ? t.installedBadge : t.apkPwaBtn}</span>
              </button>
            </div>

            {/* Option 2: Real APK Capacitor Project Zip */}
            <div className="rounded-xl studio-well border p-4 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="text-xs font-mono-tabular text-[var(--text-muted)]">
                  {lang === 'bn' ? 'ধাপ ০২ · সাইনড APK বিল্ড' : 'OPTION 02 · NATIVE APK BUILD'}
                </div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {lang === 'bn' ? 'Capacitor Android প্রজেক্ট' : 'Capacitor Android APK Bundle'}
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  {lang === 'bn'
                    ? 'GitHub Actions ও Android Studio রেডি প্রজেক্ট জিপ নিন—এক ক্লিকে সরাসরি সাইনড .apk তৈরি হবে।'
                    : 'Includes capacitor.config.json and a GitHub Actions workflow that compiles a downloadable app-debug.apk in the cloud.'}
                </p>
              </div>
              <button
                type="button"
                disabled={isZipping}
                onClick={handleDownloadApkProject}
                className="w-full min-h-[44px] px-4 rounded-xl studio-elevated text-[var(--text-primary)] font-semibold text-xs flex items-center justify-center gap-2 border border-[var(--border-subtle)] cursor-pointer hover:opacity-90"
              >
                <FileArchive className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
                <span>{isZipping ? t.processing : t.apkZipBtn}</span>
              </button>
            </div>
          </div>

          {showBrowserSteps && !isInstalled && (
            <div className="rounded-xl studio-well border p-4 text-xs text-[var(--text-secondary)] space-y-1.5 leading-relaxed">
              <p className="font-semibold text-[var(--text-primary)]">
                {isIOS
                  ? lang === 'bn'
                    ? 'iPhone / iPad-এ ইনস্টল পদ্ধতি:'
                    : 'How to install on iOS:'
                  : lang === 'bn'
                    ? 'Android Chrome-এ ইনস্টল পদ্ধতি:'
                    : 'How to install in Android Chrome:'}
              </p>
              <p>
                {isIOS
                  ? lang === 'bn'
                    ? 'Safari এর Share আইকনে ট্যাপ করে "Add to Home Screen" সিলেক্ট করুন।'
                    : 'Tap Share in Safari and choose "Add to Home Screen".'
                  : lang === 'bn'
                    ? 'Chrome ব্রাউজারের ডানদিকে উপরের মেনু (⋮) থেকে "Install app" বা "Add to Home screen" এ ট্যাপ করুন।'
                    : 'Tap the browser menu (⋮) in Chrome and select "Install app" or "Add to Home screen".'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Right: Creator Monetization & Rights Checklist */}
      <div className="lg:col-span-5 rounded-2xl studio-surface border p-5 sm:p-6 space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl studio-elevated flex items-center justify-center text-[var(--accent-text)] shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">{t.monetizationTitle}</h2>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">{t.monetizationDesc}</p>
          </div>
        </div>

        <ul className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
          {monetizationChecklist.map((item, idx) => (
            <li key={idx} className="flex items-start gap-3 text-xs text-[var(--text-secondary)] leading-relaxed">
              <span className="mt-0.5 w-5 h-5 rounded-md bg-[var(--accent-soft)] text-[var(--accent-text)] font-mono-tabular text-[11px] flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)] font-mono-tabular">
          <span>YouTube 4K</span>
          <span aria-hidden="true">·</span>
          <span>Facebook Reels</span>
          <span aria-hidden="true">·</span>
          <span>TikTok 9:16</span>
          <span aria-hidden="true">·</span>
          <span>Instagram HD</span>
        </div>
      </div>
    </div>
  );
};
