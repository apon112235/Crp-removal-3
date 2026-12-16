import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Check,
  Copy,
  KeyRound,
  Lock,
  LogOut,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import {
  LICENSE_PLANS,
  activateSecurityCode,
  claimAdminPasscode,
  extract21Digits,
  fetchAdminBootstrapStatus,
  format21DigitGroups,
  generateAdminCode,
  getRemainingDays,
  listAdminCodes,
  loginAdminPasscode,
  revokeAdminCode,
  type ActiveLicenseInfo,
  type AdminCodeRecord,
  type LicensePlanId,
} from '../lib/licenseManager';
import { copyTextToClipboard } from '../lib/shareHelper';
import type { Lang, Translations } from '../lib/i18n';

interface Props {
  t: Translations;
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  deviceId: string;
  isModal: boolean;
  expiredNotice?: boolean;
  adminToken: string | null;
  onSetAdminToken: (token: string | null) => void;
  onActivated: (license: ActiveLicenseInfo) => void;
  onCloseModal?: () => void;
  activeLicense: ActiveLicenseInfo | null;
}

export const ActivationGateModal: React.FC<Props> = ({
  t,
  lang,
  onChangeLang,
  deviceId,
  isModal,
  expiredNotice,
  adminToken,
  onSetAdminToken,
  onActivated,
  onCloseModal,
  activeLicense,
}) => {
  const [codeDigits, setCodeDigits] = useState('');
  const [isActivating, setIsActivating] = useState(false);
  const [activateError, setActivateError] = useState<string | null>(null);
  const [activateSuccess, setActivateSuccess] = useState<string | null>(null);

  const [showAdmin, setShowAdmin] = useState(false);
  const [needsClaim, setNeedsClaim] = useState<boolean | null>(null);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [adminAuthLoading, setAdminAuthLoading] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);

  const [selectedPlan, setSelectedPlan] = useState<LicensePlanId>('1m');
  const [buyerNote, setBuyerNote] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [latestPlainCode, setLatestPlainCode] = useState<{
    code: string;
    planId: LicensePlanId;
  } | null>(null);
  const [copiedFlag, setCopiedFlag] = useState<'code' | 'msg' | null>(null);
  const [codesHistory, setCodesHistory] = useState<AdminCodeRecord[]>([]);

  useEffect(() => {
    if (!showAdmin) return;
    let active = true;
    fetchAdminBootstrapStatus()
      .then((res) => {
        if (!active) return;
        setNeedsClaim(res.needsClaim);
        setEnvConfigured(res.envConfigured);
      })
      .catch(() => {
        if (!active) return;
        setNeedsClaim(false);
      });
    return () => {
      active = false;
    };
  }, [showAdmin]);

  useEffect(() => {
    if (!showAdmin || !adminToken) return;
    let active = true;
    listAdminCodes(adminToken)
      .then((items) => {
        if (active) setCodesHistory(items);
      })
      .catch((err) => {
        if (!active) return;
        if ((err as Error).message === 'UNAUTHORIZED') {
          onSetAdminToken(null);
        }
      });
    return () => {
      active = false;
    };
  }, [showAdmin, adminToken, onSetAdminToken]);

  const mapActivateError = (errorCode?: string, fallback?: string): string => {
    if (lang === 'en') return fallback || 'Invalid activation code.';
    switch (errorCode) {
      case 'INVALID_FORMAT':
        return 'অনুগ্রহ করে সম্পূর্ণ ২১ ডিজিটের সঠিক কোড লিখুন।';
      case 'NOT_FOUND':
        return '২১ ডিজিটের কোডটি সঠিক নয়। এডমিনের কাছ থেকে সঠিক কোড নিন।';
      case 'REVOKED':
        return 'এই অ্যাক্টিভেশন কোডটি এডমিন কর্তৃক বাতিল করা হয়েছে।';
      case 'ALREADY_USED':
        return 'এই কোডটি ইতোমধ্যে অন্য ডিভাইসে ব্যবহৃত হয়েছে।';
      case 'EXPIRED':
        return 'এই কোডের মেয়াদ শেষ হয়ে গেছে। নতুন ২১ ডিজিটের কোড নিন।';
      case 'RATE_LIMITED':
        return 'অনেকবার ভুল কোড দেওয়া হয়েছে। ৫ মিনিট পর আবার চেষ্টা করুন।';
      default:
        return 'কোড যাচাই করা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।';
    }
  };

  const handleActivateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = extract21Digits(codeDigits);
    if (digits.length !== 21) {
      setActivateError(
        lang === 'bn'
          ? `এখন পর্যন্ত ${digits.length} সংখ্যা দিয়েছেন — সম্পূর্ণ ২১ সংখ্যা লিখুন।`
          : `Entered ${digits.length} of 21 digits — please enter all 21 digits.`
      );
      return;
    }

    setActivateError(null);
    setActivateSuccess(null);
    setIsActivating(true);
    try {
      const res = await activateSecurityCode(digits, deviceId);
      if (!res.ok || !res.license) {
        setActivateError(mapActivateError(res.errorCode, res.error));
        return;
      }
      setActivateSuccess(
        lang === 'bn'
          ? 'অ্যাপ সফলভাবে অ্যাক্টিভ হয়েছে! স্টুডিও চালু হচ্ছে...'
          : 'App activated successfully! Opening studio...'
      );
      setCodeDigits('');
      onActivated(res.license);
    } catch {
      setActivateError(
        lang === 'bn'
          ? 'সার্ভারের সাথে সংযোগ হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'Could not reach server. Please check connection and retry.'
      );
    } finally {
      setIsActivating(false);
    }
  };

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passcodeInput.trim().length < 6) {
      setAdminError(
        lang === 'bn'
          ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
          : 'Passcode must be at least 6 characters.'
      );
      return;
    }

    setAdminError(null);
    setAdminAuthLoading(true);
    try {
      const res = needsClaim
        ? await claimAdminPasscode(passcodeInput.trim())
        : await loginAdminPasscode(passcodeInput.trim());
      if (!res.ok || !res.token) {
        setAdminError(
          lang === 'bn'
            ? res.error || 'অ্যাডমিন পাসওয়ার্ড সঠিক নয়।'
            : res.error || 'Invalid admin passcode.'
        );
        return;
      }
      setPasscodeInput('');
      setNeedsClaim(false);
      onSetAdminToken(res.token);
    } catch {
      setAdminError(
        lang === 'bn' ? 'অ্যাডমিন লগইনে সমস্যা হয়েছে।' : 'Failed to authenticate admin.'
      );
    } finally {
      setAdminAuthLoading(false);
    }
  };

  const handleGenerateCode = async () => {
    if (!adminToken) return;
    setIsGenerating(true);
    setAdminError(null);
    try {
      const res = await generateAdminCode(adminToken, selectedPlan, buyerNote);
      setLatestPlainCode({ code: res.plainCode, planId: res.record.planId });
      setCodesHistory((prev) => [res.record, ...prev]);
      setBuyerNote('');
    } catch (err) {
      if ((err as Error).message === 'UNAUTHORIZED') {
        onSetAdminToken(null);
      } else {
        setAdminError(
          lang === 'bn' ? 'নতুন কোড তৈরি করা যায়নি।' : 'Could not generate activation code.'
        );
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!adminToken) return;
    try {
      await revokeAdminCode(adminToken, id);
      setCodesHistory((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: 'revoked' } : item))
      );
    } catch (err) {
      if ((err as Error).message === 'UNAUTHORIZED') {
        onSetAdminToken(null);
      }
    }
  };

  const copyCodeValue = async (mode: 'code' | 'msg') => {
    if (!latestPlainCode) return;
    const plan = LICENSE_PLANS.find((p) => p.id === latestPlainCode.planId) ?? LICENSE_PLANS[0];
    const formatted = format21DigitGroups(latestPlainCode.code);
    const text =
      mode === 'code'
        ? latestPlainCode.code
        : lang === 'bn'
          ? `CRP Remove apk অ্যাক্টিভেশন কোড\nপ্যাকেজ: ${plan.titleBn} (${plan.priceLabelBn})\n২১-ডিজিট কোড: ${formatted}\n(কপি করে কোড বক্সে পেস্ট করুন)`
          : `CRP Remove apk Activation Code\nPlan: ${plan.titleEn} (${plan.priceLabelEn})\n21-Digit Code: ${formatted}`;
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedFlag(mode);
      setTimeout(() => setCopiedFlag(null), 2000);
    }
  };

  const outerClasses = isModal
    ? 'fixed inset-0 z-50 bg-black/75 backdrop-blur-sm overflow-y-auto p-4 sm:p-6 flex items-start sm:items-center justify-center'
    : 'min-h-screen overflow-y-auto p-4 sm:p-6 flex flex-col items-center justify-center';

  return (
    <div
      className={outerClasses}
      style={!isModal ? { background: 'var(--bg-canvas)' } : undefined}
    >
      <div className="w-full max-w-2xl rounded-2xl studio-surface border p-5 sm:p-7 space-y-6 my-auto shadow-2xl">
        {/* Header Bar */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-text)] shrink-0">
              {showAdmin ? <KeyRound className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                  {showAdmin ? t.adminPanelTitle : t.activationTitle}
                </h1>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                {showAdmin ? t.adminOwnerBadge + ': apon112235@gmail.com' : t.activationSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center p-0.5 rounded-lg studio-well border text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => onChangeLang('bn')}
                className={`px-2 py-1 rounded-md cursor-pointer ${
                  lang === 'bn'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2 py-1 rounded-md cursor-pointer ${
                  lang === 'en'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                EN
              </button>
            </div>

            {isModal && onCloseModal && (
              <button
                type="button"
                onClick={onCloseModal}
                aria-label="Close"
                className="w-9 h-9 rounded-lg studio-well border flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Expired Alert */}
        {expiredNotice && !showAdmin && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 flex items-start gap-2.5 text-xs text-amber-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {lang === 'bn'
                ? 'আপনার পূর্বের সাবস্ক্রিপশন মেয়াদ শেষ হয়েছে। পুনরায় অ্যাপ চালু করতে নতুন ২১ ডিজিটের অ্যাক্টিভেশন কোড দিন।'
                : 'Your previous activation plan has expired. Enter a new 21-digit code to reactivate.'}
            </span>
          </div>
        )}

        {/* Active Plan Banner when opened as modal */}
        {activeLicense && !showAdmin && (
          <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--accent-text)]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {t.licenseActiveLabel}:{' '}
                <strong>
                  {lang === 'bn'
                    ? LICENSE_PLANS.find((p) => p.id === activeLicense.planId)?.titleBn
                    : LICENSE_PLANS.find((p) => p.id === activeLicense.planId)?.titleEn}
                </strong>{' '}
                ({getRemainingDays(activeLicense.expiresAt)} {t.licenseDaysLeft})
              </span>
            </div>
            <span className="font-mono-tabular opacity-85">{activeLicense.maskedCode}</span>
          </div>
        )}

        {/* Mode A: User 21-Digit Activation Entry + 3 Plans */}
        {!showAdmin && (
          <>
            {/* 3 Subscription Tiers: 1M 300৳, 6M 400৳, 1Y 700৳ */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {t.activationPlansTitle}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {LICENSE_PLANS.map((plan) => (
                  <div
                    key={plan.id}
                    className="rounded-xl studio-well border p-4 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {lang === 'bn' ? plan.titleBn : plan.titleEn}
                      </span>
                      {(plan.badgeBn || plan.badgeEn) && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-text)]">
                          {lang === 'bn' ? plan.badgeBn : plan.badgeEn}
                        </span>
                      )}
                    </div>
                    <div className="text-2xl font-bold font-mono-tabular text-[var(--accent-text)]">
                      {lang === 'bn' ? plan.priceLabelBn : plan.priceLabelEn}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {lang === 'bn' ? plan.durationLabelBn : plan.durationLabelEn}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 21-Digit Security Code Input Form */}
            <form onSubmit={handleActivateSubmit} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="activation-code-input"
                  className="text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {t.activationCodeLabel}
                </label>
                <span
                  className={`text-xs font-mono-tabular font-semibold ${
                    codeDigits.length === 21
                      ? 'text-[var(--accent-text)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {codeDigits.length} / 21
                </span>
              </div>

              <input
                id="activation-code-input"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder={t.activationCodePlaceholder}
                value={format21DigitGroups(codeDigits)}
                onChange={(e) => {
                  setCodeDigits(extract21Digits(e.target.value));
                  setActivateError(null);
                }}
                className="w-full min-h-[48px] px-4 rounded-xl studio-well border border-[var(--border-subtle)] text-sm sm:text-base font-mono-tabular tracking-wider text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:border-[var(--accent)]"
              />

              {activateError && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 flex items-start gap-2 text-xs text-red-400">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{activateError}</span>
                </div>
              )}

              {activateSuccess && (
                <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-3 flex items-center gap-2 text-xs text-[var(--accent-text)]">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{activateSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isActivating || codeDigits.length !== 21}
                className="w-full min-h-[46px] px-5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-[var(--accent-fg)] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Unlock className="w-4 h-4 shrink-0" />
                <span>{isActivating ? t.activatingBtn : t.activateNowBtn}</span>
              </button>
            </form>

            <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                {t.activationContactHint}
              </p>
              <button
                type="button"
                onClick={() => setShowAdmin(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{t.adminAccessBtn}</span>
              </button>
            </div>
          </>
        )}

        {/* Mode B: Owner Admin Login / 21-Digit Code Generator */}
        {showAdmin && (
          <div className="space-y-5">
            {!adminToken ? (
              <form onSubmit={handleAdminAuthSubmit} className="space-y-4">
                <div className="rounded-xl studio-well border p-4 space-y-2">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {needsClaim ? t.adminClaimTitle : t.adminUnlockBtn}
                  </div>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    {needsClaim
                      ? t.adminClaimDesc
                      : envConfigured
                        ? lang === 'bn'
                          ? 'আপনার সেট করা সিক্রেট অ্যাডমিন পাসওয়ার্ড দিয়ে লগইন করুন।'
                          : 'Enter your configured environment admin passcode.'
                        : lang === 'bn'
                          ? 'আপনার সেট করা গোপন অ্যাডমিন পাসওয়ার্ড দিয়ে ২১-ডিজিট কোড প্যানেল খুলুন।'
                          : 'Enter your claimed admin passcode to open the 21-digit code generator.'}
                  </p>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {t.adminPasscodeLabel}
                  </span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={passcodeInput}
                    onChange={(e) => {
                      setPasscodeInput(e.target.value);
                      setAdminError(null);
                    }}
                    placeholder="••••••••"
                    className="w-full min-h-[44px] px-3.5 rounded-xl studio-well border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </label>

                {adminError && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 flex items-start gap-2 text-xs text-red-400">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{adminError}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={adminAuthLoading}
                    className="flex-1 min-h-[44px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>
                      {adminAuthLoading
                        ? t.processing
                        : needsClaim
                          ? t.adminClaimTitle
                          : t.adminUnlockBtn}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAdmin(false)}
                    className="min-h-[44px] px-4 rounded-xl studio-elevated border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                  >
                    {lang === 'bn' ? 'পেছনে যান' : 'Back'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-5">
                {/* Admin Actions Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl studio-well border p-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (onCloseModal) {
                        onCloseModal();
                      } else {
                        setShowAdmin(false);
                      }
                    }}
                    className="min-h-[38px] px-3.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t.adminUseStudioBtn}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAdmin(false)}
                      className="min-h-[38px] px-3 rounded-lg studio-elevated border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] cursor-pointer"
                    >
                      {lang === 'bn' ? 'কোড এন্ট্রি স্ক্রিন' : 'Activation Screen'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSetAdminToken(null);
                        setLatestPlainCode(null);
                      }}
                      className="min-h-[38px] px-3 rounded-lg studio-elevated border border-[var(--border-subtle)] text-xs text-red-400 flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{lang === 'bn' ? 'লগআউট' : 'Sign Out'}</span>
                    </button>
                  </div>
                </div>

                {/* Plan Selector for Code Generation */}
                <div className="grid grid-cols-3 gap-2.5">
                  {LICENSE_PLANS.map((plan) => {
                    const active = selectedPlan === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedPlan(plan.id)}
                        className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]'
                            : 'studio-well border-[var(--border-subtle)] text-[var(--text-primary)]'
                        }`}
                      >
                        <div className="text-xs font-semibold">
                          {lang === 'bn' ? plan.titleBn : plan.titleEn}
                        </div>
                        <div className="text-base font-bold font-mono-tabular mt-0.5">
                          {lang === 'bn' ? plan.priceLabelBn : plan.priceLabelEn}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Optional Buyer Note + Generate CTA */}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    maxLength={80}
                    value={buyerNote}
                    onChange={(e) => setBuyerNote(e.target.value)}
                    placeholder={t.adminBuyerNotePlaceholder}
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl studio-well border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={handleGenerateCode}
                    className="min-h-[44px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-semibold text-xs flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>{isGenerating ? t.processing : t.adminGenerateBtn}</span>
                  </button>
                </div>

                {adminError && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400">
                    {adminError}
                  </div>
                )}

                {/* Newly Generated 21-Digit Code Display */}
                {latestPlainCode && (
                  <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-4 space-y-3">
                    <div className="text-xs font-semibold text-[var(--accent-text)]">
                      {t.adminGeneratedCodeLabel}
                    </div>
                    <div className="rounded-lg studio-surface border px-3 py-2.5 font-mono-tabular text-base sm:text-lg font-bold tracking-wider text-[var(--text-primary)] text-center select-all">
                      {format21DigitGroups(latestPlainCode.code)}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void copyCodeValue('code')}
                        className="flex-1 min-h-[38px] px-3 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {copiedFlag === 'code' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{t.adminCopyCode}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void copyCodeValue('msg')}
                        className="flex-1 min-h-[38px] px-3 rounded-lg studio-elevated border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {copiedFlag === 'msg' ? (
                          <Check className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                        )}
                        <span>{t.adminCopyMessage}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Issued Codes Ledger */}
                {codesHistory.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                    <div className="text-xs font-semibold text-[var(--text-muted)]">
                      {t.adminHistoryTitle} ({codesHistory.length})
                    </div>
                    <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                      {codesHistory.map((item) => {
                        const statusLabel =
                          lang === 'bn'
                            ? item.status === 'unused'
                              ? 'অব্যবহৃত'
                              : item.status === 'active'
                                ? 'সক্রিয়'
                                : item.status === 'expired'
                                  ? 'মেয়াদোত্তীর্ণ'
                                  : 'বাতিল'
                            : item.status.toUpperCase();
                        return (
                          <div
                            key={item.id}
                            className="rounded-xl studio-well border px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="font-mono-tabular font-semibold text-[var(--text-primary)] truncate">
                                {item.maskedCode}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                                <span>{item.priceBdt}৳</span>
                                <span>·</span>
                                <span>{item.durationDays}d</span>
                                <span>·</span>
                                <span
                                  className={
                                    item.status === 'active'
                                      ? 'text-[var(--accent-text)] font-semibold'
                                      : item.status === 'revoked'
                                        ? 'text-red-400'
                                        : ''
                                  }
                                >
                                  {statusLabel}
                                </span>
                                {item.note && (
                                  <>
                                    <span>·</span>
                                    <span className="truncate max-w-[140px]">{item.note}</span>
                                  </>
                                )}
                              </div>
                            </div>
                            {item.status !== 'revoked' && (
                              <button
                                type="button"
                                onClick={() => void handleRevoke(item.id)}
                                className="shrink-0 px-2.5 py-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                              >
                                <Ban className="w-3 h-3" />
                                <span>{t.adminRevokeBtn}</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
