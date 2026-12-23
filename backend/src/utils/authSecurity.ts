import crypto from 'crypto';
import { prisma } from './prisma';

const OTP_SECRET = process.env.OTP_SECRET || process.env.JWT_SECRET || 'workverse-dev-otp-secret';
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function hmacOtp(challengeKey: string, code: string): string {
  return crypto.createHmac('sha256', OTP_SECRET).update(`${challengeKey}:${code}`).digest('hex');
}

export function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizePhone(raw: string, countryCode = '+91'): string | null {
  const cleaned = raw.replace(/[\s()-]/g, '').trim();
  if (!cleaned) return null;
  if (cleaned.startsWith('+')) {
    return /^\+[1-9]\d{7,14}$/.test(cleaned) ? cleaned : null;
  }
  const cc = countryCode.startsWith('+') ? countryCode : `+${countryCode}`;
  const digits = cleaned.replace(/^0+/, '');
  const full = `${cc}${digits}`;
  return /^\+[1-9]\d{7,14}$/.test(full) ? full : null;
}

export function maskDestination(dest: string, type: 'EMAIL' | 'PHONE'): string {
  if (type === 'EMAIL') {
    const [local, domain] = dest.split('@');
    if (!local || !domain) return '***';
    return `${local.slice(0, 2)}${'*'.repeat(Math.max(2, local.length - 2))}@${domain}`;
  }
  if (dest.length <= 4) return '****';
  return `${dest.slice(0, 3)}${'*'.repeat(Math.max(4, dest.length - 7))}${dest.slice(-4)}`;
}

export function deriveDeviceLabel(userAgent?: string): string {
  if (!userAgent) return 'Web Browser';
  if (/edg/i.test(userAgent)) return 'Edge Browser';
  if (/chrome/i.test(userAgent)) return 'Chrome Browser';
  if (/safari/i.test(userAgent) && !/chrome/i.test(userAgent)) return 'Safari Browser';
  if (/firefox/i.test(userAgent)) return 'Firefox Browser';
  if (/mobile/i.test(userAgent)) return 'Mobile Browser';
  return 'Web Browser';
}

export function scorePasswordStrength(password: string): {
  score: number;
  label: string;
  isCommon: boolean;
} {
  const commonPasswords = new Set([
    'password',
    'password123',
    'password123!',
    '12345678',
    'qwerty123',
    'admin123',
    'workverse123',
    'letmein123',
  ]);
  const isCommon = commonPasswords.has(password.toLowerCase());
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password)) score += 1;
  if (isCommon) score = Math.min(score, 1);

  const label = score <= 1 ? 'Weak' : score <= 2 ? 'Fair' : score <= 3 ? 'Good' : 'Strong';
  return { score, label, isCommon };
}

export async function logSecurityEvent(
  userId: string,
  eventType: string,
  metadata: Record<string, string | number | boolean | null> = {}
): Promise<void> {
  try {
    await prisma.securityEvent.create({
      data: { userId, eventType, metadata },
    });
  } catch {
    // Never break auth flows if audit write fails silently
  }
}

export function generateBase32Secret(byteLen = 20): string {
  const buf = crypto.randomBytes(byteLen);
  let bits = '';
  for (const byte of buf) {
    bits += byte.toString(2).padStart(8, '0');
  }
  let out = '';
  for (let i = 0; i + 5 <= bits.length; i += 5) {
    out += BASE32_ALPHABET[parseInt(bits.slice(i, i + 5), 2)];
  }
  return out;
}

function base32ToBuffer(secret: string): Buffer {
  const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = '';
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx >= 0) bits += idx.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

export function generateTotpCode(secret: string, windowOffset = 0): string {
  const key = base32ToBuffer(secret);
  const counter = Math.floor(Date.now() / 1000 / 30) + windowOffset;
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, '0');
}

export function verifyTotpCode(secret: string, token: string): boolean {
  const clean = token.trim();
  if (!/^\d{6}$/.test(clean)) return false;
  for (const offset of [-1, 0, 1]) {
    if (generateTotpCode(secret, offset) === clean) return true;
  }
  return false;
}

export function generateRecoveryCodes(count = 6): string[] {
  return Array.from({ length: count }, () =>
    `${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
  );
}

export function parseCookies(header?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const pair of header.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}
