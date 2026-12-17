import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const OWNER_EMAIL = 'apon112235@gmail.com';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'licenses.json');

// Session signing key held in memory (uses process.env.SESSION_SECRET when configured)
const SESSION_SECRET =
  (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim()) ||
  crypto.randomBytes(32).toString('hex');

interface PlanSpec {
  id: '1m' | '6m' | '1y';
  durationDays: number;
  priceBdt: number;
  planDigit: string;
}

const SUBSCRIPTION_PLANS: Record<string, PlanSpec> = {
  '1m': { id: '1m', durationDays: 30, priceBdt: 300, planDigit: '1' },
  '6m': { id: '6m', durationDays: 180, priceBdt: 400, planDigit: '6' },
  '1y': { id: '1y', durationDays: 365, priceBdt: 700, planDigit: '9' },
};

interface AdminCredential {
  salt: string;
  hash: string;
  claimedAt: number;
}

interface StoredLicenseCode {
  id: string;
  codeHash: string;
  maskedCode: string;
  planId: '1m' | '6m' | '1y';
  durationDays: number;
  priceBdt: number;
  note: string;
  status: 'unused' | 'active' | 'revoked';
  createdAt: number;
  activatedAt: number | null;
  expiresAt: number | null;
  boundDeviceId: string | null;
}

interface LicenseStore {
  adminCredential: AdminCredential | null;
  codes: StoredLicenseCode[];
}

function loadStore(): LicenseStore {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { adminCredential: null, codes: [] };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LicenseStore>;
    return {
      adminCredential: parsed.adminCredential ?? null,
      codes: Array.isArray(parsed.codes) ? parsed.codes : [],
    };
  } catch {
    return { adminCredential: null, codes: [] };
  }
}

function saveStore(store: LicenseStore): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = path.resolve(DATA_DIR, `licenses.${process.pid}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function scryptHashPasscode(passcode: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isEnvPasscodeSet(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

function verifyAdminPasscode(passcode: string, store: LicenseStore): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass && envPass.length > 0) {
    return safeEqualHex(sha256Hex(passcode), sha256Hex(envPass));
  }
  if (!store.adminCredential) return false;
  const candidate = scryptHashPasscode(passcode, store.adminCredential.salt);
  return safeEqualHex(candidate.hash, store.adminCredential.hash);
}

function signAdminToken(): string {
  const payload = {
    sub: OWNER_EMAIL,
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 12,
    nonce: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return false;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
      sub?: string;
    };
    return (
      payload.role === 'admin' &&
      payload.sub === OWNER_EMAIL &&
      typeof payload.exp === 'number' &&
      payload.exp > Date.now()
    );
  } catch {
    return false;
  }
}

function generateTwentyOneDigitCode(plan: PlanSpec): string {
  // Exact 21-digit numeric code: 1 plan digit + 19 crypto-random digits + 1 Luhn-style check digit
  let body = plan.planDigit;
  for (let i = 0; i < 19; i++) {
    body += String(crypto.randomInt(0, 10));
  }
  let sum = 0;
  for (let i = 0; i < body.length; i++) {
    const d = Number(body[i]);
    sum += i % 2 === 0 ? d : (d * 3) % 10;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return `${body}${checkDigit}`;
}

function formatMaskedCode(code: string): string {
  return `•••••••-•••••••-${code.slice(-7)}`;
}

// Simple in-memory rate limiter for auth & activation attempts
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxAttempts = 20, windowMs = 5 * 60 * 1000): boolean {
  const now = Date.now();
  const entry = failedAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    return true;
  }
  return entry.count < maxAttempts;
}

function recordFailedAttempt(key: string, windowMs = 5 * 60 * 1000): void {
  const now = Date.now();
  const entry = failedAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    failedAttempts.set(key, { count: 1, resetAt: now + windowMs });
  } else {
    entry.count += 1;
  }
}

function clearFailedAttempts(key: string): void {
  failedAttempts.delete(key);
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Session expired or invalid' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '64kb' }));

  // Public: Check admin setup requirement (never leaks any secrets)
  app.get('/api/admin/bootstrap-status', (_req: Request, res: Response) => {
    const store = loadStore();
    const envConfigured = isEnvPasscodeSet();
    res.json({
      ownerEmail: OWNER_EMAIL,
      needsClaim: !envConfigured && !store.adminCredential,
      envConfigured,
    });
  });

  // One-time Admin Claim (only when ADMIN_PASSCODE env is unset and no credential exists yet)
  app.post('/api/admin/claim', (req: Request, res: Response) => {
    if (isEnvPasscodeSet()) {
      res.status(409).json({ error: 'Admin passcode is already managed by environment configuration.' });
      return;
    }
    const store = loadStore();
    if (store.adminCredential) {
      res.status(409).json({ error: 'Admin passcode has already been claimed.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 128) {
      res.status(400).json({ error: 'Passcode must be between 6 and 128 characters.' });
      return;
    }
    const hashed = scryptHashPasscode(passcode);
    store.adminCredential = {
      salt: hashed.salt,
      hash: hashed.hash,
      claimedAt: Date.now(),
    };
    saveStore(store);
    const token = signAdminToken();
    res.json({ token, ownerEmail: OWNER_EMAIL });
  });

  // Admin Login
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    const rlKey = `admin:${clientIp}`;
    if (!checkRateLimit(rlKey)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode || passcode.length > 128) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }
    const store = loadStore();
    if (!verifyAdminPasscode(passcode, store)) {
      recordFailedAttempt(rlKey);
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }
    clearFailedAttempts(rlKey);
    const token = signAdminToken();
    res.json({ token, ownerEmail: OWNER_EMAIL });
  });

  // Admin: List generated 21-digit codes (masked for security)
  app.get('/api/admin/codes', requireAdminAuth, (_req: Request, res: Response) => {
    const store = loadStore();
    const now = Date.now();
    const items = [...store.codes]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 100)
      .map((item) => ({
        id: item.id,
        maskedCode: item.maskedCode,
        planId: item.planId,
        durationDays: item.durationDays,
        priceBdt: item.priceBdt,
        note: item.note,
        status:
          item.status === 'active' && item.expiresAt && item.expiresAt <= now
            ? 'expired'
            : item.status,
        createdAt: item.createdAt,
        activatedAt: item.activatedAt,
        expiresAt: item.expiresAt,
      }));
    res.json({ codes: items });
  });

  // Admin: Generate a new 21-digit activation code
  app.post('/api/admin/codes', requireAdminAuth, (req: Request, res: Response) => {
    const planId = typeof req.body?.planId === 'string' ? req.body.planId : '';
    const plan = SUBSCRIPTION_PLANS[planId];
    if (!plan) {
      res.status(400).json({ error: 'Invalid subscription plan.' });
      return;
    }
    const rawNote = typeof req.body?.note === 'string' ? req.body.note.trim() : '';
    const note = rawNote.slice(0, 80);

    const store = loadStore();
    let plainCode = generateTwentyOneDigitCode(plan);
    let codeHash = sha256Hex(plainCode);
    while (store.codes.some((c) => c.codeHash === codeHash)) {
      plainCode = generateTwentyOneDigitCode(plan);
      codeHash = sha256Hex(plainCode);
    }

    const record: StoredLicenseCode = {
      id: crypto.randomUUID(),
      codeHash,
      maskedCode: formatMaskedCode(plainCode),
      planId: plan.id,
      durationDays: plan.durationDays,
      priceBdt: plan.priceBdt,
      note,
      status: 'unused',
      createdAt: Date.now(),
      activatedAt: null,
      expiresAt: null,
      boundDeviceId: null,
    };

    store.codes.push(record);
    saveStore(store);

    res.json({
      plainCode,
      record: {
        id: record.id,
        maskedCode: record.maskedCode,
        planId: record.planId,
        durationDays: record.durationDays,
        priceBdt: record.priceBdt,
        note: record.note,
        status: record.status,
        createdAt: record.createdAt,
        activatedAt: record.activatedAt,
        expiresAt: record.expiresAt,
      },
    });
  });

  // Admin: Revoke an existing code
  app.post('/api/admin/codes/:id/revoke', requireAdminAuth, (req: Request, res: Response) => {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    if (!/^[a-zA-Z0-9-]{8,64}$/.test(id)) {
      res.status(400).json({ error: 'Invalid code ID.' });
      return;
    }
    const store = loadStore();
    const target = store.codes.find((c) => c.id === id);
    if (!target) {
      res.status(404).json({ error: 'Code not found.' });
      return;
    }
    target.status = 'revoked';
    saveStore(store);
    res.json({ ok: true, id: target.id, status: target.status });
  });

  // Public: Check current device activation status
  app.get('/api/license/status', (req: Request, res: Response) => {
    const deviceId = typeof req.query.deviceId === 'string' ? req.query.deviceId.trim() : '';
    if (!/^[a-zA-Z0-9_-]{8,80}$/.test(deviceId)) {
      res.status(400).json({ error: 'Invalid device identifier.' });
      return;
    }
    const store = loadStore();
    const now = Date.now();
    const matching = store.codes
      .filter((c) => c.boundDeviceId === deviceId && c.status === 'active')
      .sort((a, b) => (b.expiresAt ?? 0) - (a.expiresAt ?? 0))[0];

    if (!matching || !matching.expiresAt) {
      res.json({ active: false, license: null });
      return;
    }

    if (matching.expiresAt <= now) {
      res.json({
        active: false,
        expired: true,
        license: {
          planId: matching.planId,
          priceBdt: matching.priceBdt,
          durationDays: matching.durationDays,
          activatedAt: matching.activatedAt,
          expiresAt: matching.expiresAt,
          maskedCode: matching.maskedCode,
        },
      });
      return;
    }

    res.json({
      active: true,
      expired: false,
      license: {
        planId: matching.planId,
        priceBdt: matching.priceBdt,
        durationDays: matching.durationDays,
        activatedAt: matching.activatedAt,
        expiresAt: matching.expiresAt,
        maskedCode: matching.maskedCode,
      },
    });
  });

  // Public: Redeem/activate a 21-digit security code
  app.post('/api/license/activate', (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    const rlKey = `activate:${clientIp}`;
    if (!checkRateLimit(rlKey)) {
      res.status(429).json({
        errorCode: 'RATE_LIMITED',
        error: 'Too many invalid attempts. Please wait 5 minutes.',
      });
      return;
    }

    const rawCode = typeof req.body?.code === 'string' ? req.body.code : '';
    const digits = rawCode.replace(/\D/g, '');
    const deviceId = typeof req.body?.deviceId === 'string' ? req.body.deviceId.trim() : '';

    if (!/^\d{21}$/.test(digits)) {
      res.status(400).json({
        errorCode: 'INVALID_FORMAT',
        error: 'Activation code must be exactly 21 digits.',
      });
      return;
    }
    if (!/^[a-zA-Z0-9_-]{8,80}$/.test(deviceId)) {
      res.status(400).json({
        errorCode: 'INVALID_DEVICE',
        error: 'Invalid device identifier.',
      });
      return;
    }

    const store = loadStore();
    const codeHash = sha256Hex(digits);
    const match = store.codes.find((c) => c.codeHash === codeHash);

    if (!match) {
      recordFailedAttempt(rlKey);
      res.status(404).json({
        errorCode: 'NOT_FOUND',
        error: 'Invalid 21-digit activation code.',
      });
      return;
    }

    if (match.status === 'revoked') {
      res.status(403).json({
        errorCode: 'REVOKED',
        error: 'This activation code has been revoked by the owner.',
      });
      return;
    }

    const now = Date.now();
    if (match.status === 'active') {
      if (match.boundDeviceId && match.boundDeviceId !== deviceId) {
        res.status(409).json({
          errorCode: 'ALREADY_USED',
          error: 'This activation code is already used on another device.',
        });
        return;
      }
      if (match.expiresAt && match.expiresAt <= now) {
        res.status(403).json({
          errorCode: 'EXPIRED',
          error: 'This activation code has expired.',
        });
        return;
      }
    } else {
      match.status = 'active';
      match.boundDeviceId = deviceId;
      match.activatedAt = now;
      match.expiresAt = now + match.durationDays * 24 * 60 * 60 * 1000;
      saveStore(store);
    }

    clearFailedAttempts(rlKey);
    res.json({
      active: true,
      license: {
        planId: match.planId,
        priceBdt: match.priceBdt,
        durationDays: match.durationDays,
        activatedAt: match.activatedAt,
        expiresAt: match.expiresAt,
        maskedCode: match.maskedCode,
      },
    });
  });

  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`CRP Remove apk server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
