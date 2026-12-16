export type LicensePlanId = '1m' | '6m' | '1y';

export interface LicensePlanOption {
  id: LicensePlanId;
  durationDays: number;
  priceBdt: number;
  titleBn: string;
  titleEn: string;
  durationLabelBn: string;
  durationLabelEn: string;
  priceLabelBn: string;
  priceLabelEn: string;
  badgeBn?: string;
  badgeEn?: string;
}

export const LICENSE_PLANS: LicensePlanOption[] = [
  {
    id: '1m',
    durationDays: 30,
    priceBdt: 300,
    titleBn: '১ মাস প্যাক',
    titleEn: '1 Month Plan',
    durationLabelBn: '৩০ দিন মেয়াদ',
    durationLabelEn: '30 Days Access',
    priceLabelBn: '৩০০৳',
    priceLabelEn: '300 BDT',
  },
  {
    id: '6m',
    durationDays: 180,
    priceBdt: 400,
    titleBn: '৬ মাস প্যাক',
    titleEn: '6 Months Plan',
    durationLabelBn: '১৮০ দিন মেয়াদ',
    durationLabelEn: '180 Days Access',
    priceLabelBn: '৪০০৳',
    priceLabelEn: '400 BDT',
    badgeBn: 'জনপ্রিয়',
    badgeEn: 'Popular',
  },
  {
    id: '1y',
    durationDays: 365,
    priceBdt: 700,
    titleBn: '১ বছর প্যাক',
    titleEn: '1 Year Plan',
    durationLabelBn: '৩৬৫ দিন মেয়াদ',
    durationLabelEn: '365 Days Access',
    priceLabelBn: '৭০০৳',
    priceLabelEn: '700 BDT',
    badgeBn: 'সেরা সাশ্রয়',
    badgeEn: 'Best Value',
  },
];

export interface ActiveLicenseInfo {
  planId: LicensePlanId;
  priceBdt: number;
  durationDays: number;
  activatedAt: number | null;
  expiresAt: number;
  maskedCode: string;
}

export interface AdminCodeRecord {
  id: string;
  maskedCode: string;
  planId: LicensePlanId;
  durationDays: number;
  priceBdt: number;
  note: string;
  status: 'unused' | 'active' | 'revoked' | 'expired';
  createdAt: number;
  activatedAt: number | null;
  expiresAt: number | null;
}

const DEVICE_ID_STORAGE_KEY = 'clearframe-device-id';
const LICENSE_CACHE_STORAGE_KEY = 'clearframe-license-cache-v1';

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,80}$/.test(existing)) {
      return existing;
    }
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    const id = `cf_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, id);
    return id;
  } catch {
    return `cf_session_${Date.now()}`;
  }
}

export function getCachedLicense(): ActiveLicenseInfo | null {
  try {
    const raw = localStorage.getItem(LICENSE_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveLicenseInfo>;
    if (
      !parsed ||
      typeof parsed.expiresAt !== 'number' ||
      (parsed.planId !== '1m' && parsed.planId !== '6m' && parsed.planId !== '1y')
    ) {
      return null;
    }
    if (parsed.expiresAt <= Date.now()) {
      localStorage.removeItem(LICENSE_CACHE_STORAGE_KEY);
      return null;
    }
    return parsed as ActiveLicenseInfo;
  } catch {
    return null;
  }
}

export function saveCachedLicense(license: ActiveLicenseInfo | null): void {
  try {
    if (!license) {
      localStorage.removeItem(LICENSE_CACHE_STORAGE_KEY);
    } else {
      localStorage.setItem(LICENSE_CACHE_STORAGE_KEY, JSON.stringify(license));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function extract21Digits(input: string): string {
  return input.replace(/\D/g, '').slice(0, 21);
}

export function format21DigitGroups(digits: string): string {
  const clean = extract21Digits(digits);
  const parts: string[] = [];
  for (let i = 0; i < clean.length; i += 7) {
    parts.push(clean.slice(i, i + 7));
  }
  return parts.join('-');
}

export function getRemainingDays(expiresAt: number): number {
  const diff = expiresAt - Date.now();
  if (diff <= 0) return 0;
  return Math.ceil(diff / (24 * 60 * 60 * 1000));
}

export async function fetchLicenseStatus(deviceId: string): Promise<{
  active: boolean;
  expired?: boolean;
  license: ActiveLicenseInfo | null;
}> {
  const res = await fetch(`/api/license/status?deviceId=${encodeURIComponent(deviceId)}`);
  if (!res.ok) {
    throw new Error('Failed to check license status');
  }
  return (await res.json()) as {
    active: boolean;
    expired?: boolean;
    license: ActiveLicenseInfo | null;
  };
}

export async function activateSecurityCode(
  code: string,
  deviceId: string
): Promise<{
  ok: boolean;
  license?: ActiveLicenseInfo;
  errorCode?: string;
  error?: string;
}> {
  const res = await fetch('/api/license/activate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: extract21Digits(code), deviceId }),
  });
  const data = (await res.json()) as {
    active?: boolean;
    license?: ActiveLicenseInfo;
    errorCode?: string;
    error?: string;
  };
  if (!res.ok || !data.active || !data.license) {
    return {
      ok: false,
      errorCode: data.errorCode || 'UNKNOWN',
      error: data.error || 'Activation failed',
    };
  }
  return { ok: true, license: data.license };
}

export async function fetchAdminBootstrapStatus(): Promise<{
  ownerEmail: string;
  needsClaim: boolean;
  envConfigured: boolean;
}> {
  const res = await fetch('/api/admin/bootstrap-status');
  if (!res.ok) {
    throw new Error('Failed to load admin status');
  }
  return (await res.json()) as {
    ownerEmail: string;
    needsClaim: boolean;
    envConfigured: boolean;
  };
}

export async function claimAdminPasscode(passcode: string): Promise<{
  ok: boolean;
  token?: string;
  ownerEmail?: string;
  error?: string;
}> {
  const res = await fetch('/api/admin/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = (await res.json()) as { token?: string; ownerEmail?: string; error?: string };
  if (!res.ok || !data.token) {
    return { ok: false, error: data.error || 'Claim failed' };
  }
  return { ok: true, token: data.token, ownerEmail: data.ownerEmail };
}

export async function loginAdminPasscode(passcode: string): Promise<{
  ok: boolean;
  token?: string;
  ownerEmail?: string;
  error?: string;
}> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = (await res.json()) as { token?: string; ownerEmail?: string; error?: string };
  if (!res.ok || !data.token) {
    return { ok: false, error: data.error || 'Login failed' };
  }
  return { ok: true, token: data.token, ownerEmail: data.ownerEmail };
}

export async function listAdminCodes(token: string): Promise<AdminCodeRecord[]> {
  const res = await fetch('/api/admin/codes', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(res.status === 401 ? 'UNAUTHORIZED' : 'FAILED');
  }
  const data = (await res.json()) as { codes: AdminCodeRecord[] };
  return data.codes || [];
}

export async function generateAdminCode(
  token: string,
  planId: LicensePlanId,
  note: string
): Promise<{ plainCode: string; record: AdminCodeRecord }> {
  const res = await fetch('/api/admin/codes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ planId, note }),
  });
  if (!res.ok) {
    throw new Error(res.status === 401 ? 'UNAUTHORIZED' : 'FAILED');
  }
  return (await res.json()) as { plainCode: string; record: AdminCodeRecord };
}

export async function revokeAdminCode(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/codes/${encodeURIComponent(id)}/revoke`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(res.status === 401 ? 'UNAUTHORIZED' : 'FAILED');
  }
}
